import { randomUUID } from 'node:crypto';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { CellValue, ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import { assertExpectedRows } from '../../../../domain/database/rules/assertExpectedRows';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { buildExplain } from '../../../../application/query/analysis/statements/buildExplain';
import { quoteTable } from '../../../../drivers/catalog/quoteTable';
import { ALL_ROWS } from '../../constants/allRows';
import { openHdbSession } from '../client/openHdbSession';
import { LIST_HANA_SCHEMAS_SQL, LIST_HANA_TABLES_SQL } from '../constants/hanaCatalogQueries';
import type { HanaOutcome } from '../model/HanaOutcome';
import type { HanaSession } from '../model/HanaSession';
import type { OpenHanaSession } from '../model/OpenHanaSession';
import { readHanaSchema } from '../schema/readHanaSchema';

const DATABASE_SQL = 'SELECT DATABASE_NAME, VERSION FROM SYS.M_DATABASE';
const PLAN_SQL =
  'SELECT OPERATOR_ID, PARENT_OPERATOR_ID, OPERATOR_NAME, OPERATOR_DETAILS, SCHEMA_NAME, TABLE_NAME, OUTPUT_SIZE, SUBTREE_COST FROM EXPLAIN_PLAN_TABLE WHERE STATEMENT_NAME = ? ORDER BY OPERATOR_ID';
const DELETE_PLAN_SQL = 'DELETE FROM EXPLAIN_PLAN_TABLE WHERE STATEMENT_NAME = ?';

// SAP HANA through hdb, its pure JavaScript client. Schemas are the namespaces. hdb cannot cancel a statement, so
// cancelling closes the session, and the next call opens another. HANA is not set read-only per session here, so the
// extension alone protects a read-only connection.
export class HanaAdapter implements DatabaseAdapter {
  private readonly kind: DriverId;
  private pending?: Promise<HanaSession>;
  private active?: HanaSession;
  private running = 0;
  private isCancelling = false;
  private readonly disconnectListeners: (() => void)[] = [];

  constructor(
    private readonly target: ConnectionTarget,
    private readonly openSession: OpenHanaSession = openHdbSession,
  ) {
    this.kind = target.kind;
  }

  async connect(): Promise<void> {
    await this.session();
  }

  async dispose(): Promise<void> {
    this.active?.close();
    this.active = undefined;
    this.pending = undefined;
  }

  onDisconnect(listener: () => void): void {
    this.disconnectListeners.push(listener);
  }

  async listDatabases(): Promise<string[]> {
    return (await this.run(DATABASE_SQL, [], ALL_ROWS)).rows.map((row) => String(row[0]));
  }

  async listNamespaces(): Promise<string[]> {
    return (await this.run(LIST_HANA_SCHEMAS_SQL, [], ALL_ROWS)).rows.map((row) => String(row[0]));
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    const { rows } = await this.run(LIST_HANA_TABLES_SQL, [namespace, namespace], ALL_ROWS);
    return rows.map((row) => ({ namespace, name: String(row[0]), kind: row[1] === 'view' ? 'view' : 'table' }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readHanaSchema(async (sql, params) => {
      const { columns, rows } = await this.run(sql, params, ALL_ROWS);
      return rows.map((row) => Object.fromEntries(columns.map((column, index) => [column, row[index]])));
    }, this.kind, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    return this.toResult(sql, [], maxRows);
  }

  // EXPLAIN PLAN fills EXPLAIN_PLAN_TABLE under a name of its own, read back as a tree and then removed.
  async explain(statement: string, maxRows: number): Promise<QueryResult> {
    const name = `aura-${randomUUID().slice(0, 8)}`;
    await this.run(buildExplain(statement, this.kind).replace(/^EXPLAIN PLAN FOR /, `EXPLAIN PLAN SET STATEMENT_NAME = '${name}' FOR `), [], 0);
    try {
      return await this.toResult(PLAN_SQL, [name], maxRows);
    } finally {
      await this.run(DELETE_PLAN_SQL, [name], 0);
    }
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.toResult(statement.sql, statement.params, ALL_ROWS);
  }

  // A save is one transaction, committed only when every statement changed the rows it expected.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    const session = await this.session();
    session.setAutoCommit(false);
    try {
      let total = 0;
      for (const statement of statements) {
        const changed = (await this.run(statement.sql, statement.params, 0)).affectedRows ?? 0;
        assertExpectedRows(statement, changed);
        total += changed;
      }
      await session.commit();
      return total;
    } catch (error) {
      await session.rollback();
      throw error;
    } finally {
      session.setAutoCommit(true);
    }
  }

  async cancelRunningQuery(): Promise<void> {
    if (this.running === 0 || !this.active) {
      return;
    }
    this.isCancelling = true;
    this.active.close();
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    yield* (await this.session()).stream(statement.sql, statement.params, batchSize);
  }

  async enforceReadOnly(): Promise<void> {
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} LIMIT ${limit}`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = (await this.run(DATABASE_SQL, [], 1)).rows;
    return row?.[1] === undefined ? undefined : String(row[1]);
  }

  private async toResult(sql: string, params: readonly CellValue[], maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const { columns, columnTypes, rows, truncated, affectedRows } = await this.run(sql, params, maxRows);
    return { columns, columnTypes, rows, truncated, affectedRows: columns.length > 0 ? undefined : affectedRows, durationMs: Date.now() - startedAt };
  }

  // A statement cut short by cancelling fails with the closed session, which is reported as cancelled.
  private async run(sql: string, params: readonly CellValue[], maxRows: number): Promise<HanaOutcome> {
    const session = await this.session();
    this.running++;
    try {
      return await session.run(sql, params, maxRows);
    } catch (error) {
      throw this.isCancelling ? new Error(l10n.t('The query was canceled.')) : error;
    } finally {
      this.running--;
      this.isCancelling = this.running > 0 && this.isCancelling;
    }
  }

  private session(): Promise<HanaSession> {
    this.pending ??= this.openSession(this.target).then(
      (session) => {
        this.active = session;
        session.onClose(() => this.forget(session));
        return session;
      },
      (error: unknown) => {
        this.pending = undefined;
        throw error;
      },
    );
    return this.pending;
  }

  // A closed session is replaced on the next call; one closed by the server, not by cancelling, is reported.
  private forget(session: HanaSession): void {
    if (this.active !== session) {
      return;
    }
    this.active = undefined;
    this.pending = undefined;
    if (!this.isCancelling) {
      this.disconnectListeners.forEach((listener) => listener());
    }
  }
}
