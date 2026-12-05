import { randomUUID } from 'node:crypto';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { AdapterContext } from '../../../../domain/database/model/AdapterContext';
import type { CellValue, ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import { assertExpectedRows } from '../../../../domain/database/rules/assertExpectedRows';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { buildExplain } from '../../../../application/query/analysis/statements/buildExplain';
import { quoteTable } from '../../../../drivers/catalog/quoteTable';
import { toOracleConnectOptions } from '../config/toOracleConnectOptions';
import { LIST_ORACLE_SCHEMAS_SQL } from '../constants/oracleCatalogQueries';
import type { OracleConnection, OracleExecuteOptions, OracleModule } from '../model/OracleModule';
import { readOracleSchema } from '../schema/readOracleSchema';
import { createOracleFetchHandler } from '../values/createOracleFetchHandler';
import { toOracleTypeName } from '../values/toOracleTypeName';
import { runOracleGuarded } from './runOracleGuarded';

const ORACLE_PACKAGE = 'oracledb';
// Text compared with a date in a filter is read in ISO form, whatever the language of the server.
const SESSION_FORMATS_SQL =
  "ALTER SESSION SET NLS_DATE_FORMAT = 'YYYY-MM-DD HH24:MI:SS' NLS_TIMESTAMP_FORMAT = 'YYYY-MM-DD HH24:MI:SS.FF' NLS_TIMESTAMP_TZ_FORMAT = 'YYYY-MM-DD HH24:MI:SS.FF TZH:TZM'";
const CURRENT_DATABASE_SQL = "SELECT SYS_CONTEXT('USERENV', 'CON_NAME') FROM dual";

interface Session {
  readonly oracledb: OracleModule;
  readonly connection: OracleConnection;
  readonly fetchTypeHandler: OracleExecuteOptions['fetchTypeHandler'];
}

interface Outcome {
  readonly columns: string[];
  readonly columnTypes: (string | undefined)[];
  readonly rows: unknown[][];
  readonly truncated: boolean;
  readonly rowsAffected?: number;
}

// Oracle is reached with node-oracledb in its thin mode, pure JavaScript, downloaded on first use. Schemas are the
// users of the database the service names. Oracle has no read-only session, so a read-only connection is protected
// by the extension alone.
export class OracleAdapter implements DatabaseAdapter {
  private readonly kind: DriverId;
  private session?: Session;

  constructor(
    private readonly target: ConnectionTarget,
    private readonly context: AdapterContext,
  ) {
    this.kind = target.kind;
  }

  async connect(): Promise<void> {
    const oracledb = (await this.context.driverPackages.load(ORACLE_PACKAGE)) as OracleModule;
    const connection = await runOracleGuarded(() => oracledb.getConnection(toOracleConnectOptions(this.target)));
    await connection.execute(SESSION_FORMATS_SQL);
    this.session = { oracledb, connection, fetchTypeHandler: createOracleFetchHandler(oracledb) };
  }

  async dispose(): Promise<void> {
    await this.session?.connection.close();
    this.session = undefined;
  }

  onDisconnect(): void {
    // node-oracledb reports a lost connection on the next call, which then fails with the reason.
  }

  async listDatabases(): Promise<string[]> {
    return (await this.execute(CURRENT_DATABASE_SQL, [], 1, true)).rows.map((row) => String(row[0]));
  }

  async listNamespaces(): Promise<string[]> {
    return (await this.execute(LIST_ORACLE_SCHEMAS_SQL, [], 0, true)).rows.map((row) => String(row[0]));
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    return (await this.readSchema(namespace)).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readOracleSchema(async (sql, binds) => {
      const { oracledb, connection, fetchTypeHandler } = this.requireSession();
      const result = await runOracleGuarded(() => connection.execute<Record<string, unknown>>(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT, fetchTypeHandler }));
      return result.rows ?? [];
    }, this.kind, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.execute(sql, [], maxRows, true);
    return { ...outcome, affectedRows: outcome.columns.length > 0 ? undefined : outcome.rowsAffected, durationMs: Date.now() - startedAt };
  }

  // EXPLAIN PLAN fills PLAN_TABLE under an id of its own, and DBMS_XPLAN shows that plan as text.
  async explain(statement: string, maxRows: number): Promise<QueryResult> {
    const id = `aura-${randomUUID().slice(0, 8)}`;
    await this.execute(buildExplain(statement, this.kind).replace(/^EXPLAIN PLAN FOR /, `EXPLAIN PLAN SET STATEMENT_ID = '${id}' FOR `), [], 0, true);
    return this.runQuery(`SELECT plan_table_output AS "PLAN" FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, '${id}', 'TYPICAL'))`, maxRows);
  }

  async queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    const startedAt = Date.now();
    const { columns, columnTypes, rows } = await this.execute(statement.sql, statement.params, 0, true);
    return { columns, columnTypes, rows, truncated: false, durationMs: Date.now() - startedAt };
  }

  // A save is one transaction, committed only when every statement changed the rows it expected.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    const { connection } = this.requireSession();
    try {
      let total = 0;
      for (const statement of statements) {
        const changed = (await this.execute(statement.sql, statement.params, 0, false)).rowsAffected ?? 0;
        assertExpectedRows(statement, changed);
        total += changed;
      }
      await connection.commit();
      return total;
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  }

  async cancelRunningQuery(): Promise<void> {
    await this.session?.connection.break();
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const { connection, fetchTypeHandler } = this.requireSession();
    const result = await runOracleGuarded(() => connection.execute<unknown[]>(statement.sql, [...statement.params], { resultSet: true, fetchTypeHandler }));
    const columns = (result.metaData ?? []).map((column) => column.name);
    const resultSet = result.resultSet;
    try {
      for (let rows = await resultSet?.getRows(batchSize); rows && rows.length > 0; rows = await resultSet?.getRows(batchSize)) {
        yield { columns, rows };
      }
    } finally {
      await resultSet?.close();
    }
  }

  async enforceReadOnly(): Promise<void> {
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} FETCH FIRST ${limit} ROWS ONLY`;
  }

  async readServerVersion(): Promise<string | undefined> {
    return this.session?.connection.oracleServerVersionString;
  }

  private async execute(sql: string, params: readonly CellValue[], maxRows: number, autoCommit: boolean): Promise<Outcome> {
    const { connection, fetchTypeHandler } = this.requireSession();
    const limit = maxRows > 0 ? maxRows + 1 : 0;
    const result = await runOracleGuarded(() => connection.execute<unknown[]>(sql, [...params], { maxRows: limit, autoCommit, fetchTypeHandler }));
    const rows = result.rows ?? [];
    return {
      columns: (result.metaData ?? []).map((column) => column.name),
      columnTypes: (result.metaData ?? []).map((column) => toOracleTypeName(column)),
      rows: maxRows > 0 ? rows.slice(0, maxRows) : rows,
      truncated: maxRows > 0 && rows.length > maxRows,
      rowsAffected: result.rowsAffected,
    };
  }

  private requireSession(): Session {
    if (!this.session) {
      throw new Error('The Oracle connection is not open');
    }
    return this.session;
  }
}
