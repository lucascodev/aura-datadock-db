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
import { quoteIdentifier } from '../../../../drivers/catalog/quoteIdentifier';
import { quoteTable } from '../../../../drivers/catalog/quoteTable';
import { ALL_ROWS } from '../../constants/allRows';
import { SnowflakeClient } from '../client/SnowflakeClient';
import { toSnowflakeEndpoint } from '../config/toSnowflakeEndpoint';
import type { SnowflakeReply } from '../model/SnowflakeReply';
import { readStatementPartitions } from '../query/readStatementPartitions';
import { readUseStatement } from '../query/readUseStatement';
import { readSnowflakeSchema } from '../schema/readSnowflakeSchema';
import { toResultRows } from '../values/toResultRows';
import { toDatabaseLabel } from './toDatabaseLabel';
import { toRecords } from './toRecords';

const HIDDEN_SCHEMA = 'INFORMATION_SCHEMA';

interface RunningStatement {
  readonly controller: AbortController;
  handle?: string;
}

// Snowflake through its SQL API. The databases of the account are listed, and the schemas of the database of the
// connection are its namespaces. Each statement runs in a session of its own, carrying the context of the
// connection, which USE statements change. There is no read-only session, so the extension alone protects a
// read-only connection; a role with only read grants protects it on the server.
export class SnowflakeAdapter implements DatabaseAdapter {
  private readonly client: SnowflakeClient;
  private readonly kind: DriverId;
  private readonly database?: string;
  private running?: RunningStatement;

  constructor(target: ConnectionTarget) {
    this.kind = target.kind;
    this.client = new SnowflakeClient(toSnowflakeEndpoint(target));
    this.database = this.client.context.database;
  }

  async connect(): Promise<void> {
    await this.client.execute('SELECT CURRENT_VERSION()', undefined);
  }

  async dispose(): Promise<void> {
    await this.cancelRunningQuery();
  }

  onDisconnect(): void {
    // Each request stands alone, so there is no session to lose.
  }

  async listDatabases(): Promise<string[]> {
    return (await this.records('SHOW DATABASES')).map((row) => toDatabaseLabel(this.kind, String(row.name)));
  }

  async listNamespaces(): Promise<string[]> {
    if (!this.database) {
      return [];
    }
    const rows = await this.records(`SELECT schema_name FROM ${this.information()}.SCHEMATA WHERE schema_name <> ? ORDER BY schema_name`, [HIDDEN_SCHEMA]);
    return rows.map((row) => String(row.schema_name));
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    if (!this.database) {
      return [];
    }
    const rows = await this.records(`SELECT table_name, table_type FROM ${this.information()}.TABLES WHERE table_schema = ? ORDER BY table_name`, [namespace]);
    return rows.map((row) => ({ namespace, name: String(row.table_name), kind: String(row.table_type).endsWith('VIEW') ? 'view' : 'table' }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    if (!this.database) {
      return Promise.resolve({ kind: this.kind, namespace, tables: [] });
    }
    return readSnowflakeSchema((sql, params) => this.records(sql, params), this.kind, this.database, namespace);
  }

  // A USE that succeeds is kept for the statements after it, since the server forgets it with its session.
  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    const result = await this.read(sql, [], maxRows);
    const change = readUseStatement(sql);
    if (change) {
      this.client.useContext(change);
    }
    return result;
  }

  explain(statement: string, maxRows: number): Promise<QueryResult> {
    return this.read(buildExplain(statement, this.kind), [], maxRows);
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.read(statement.sql, statement.params, ALL_ROWS);
  }

  // Each statement runs in a session of its own, so they cannot share a transaction; the table screen never saves.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    let total = 0;
    for (const statement of statements) {
      const affected = (await this.read(statement.sql, statement.params, 0)).affectedRows ?? 0;
      assertExpectedRows(statement, affected);
      total += affected;
    }
    return total;
  }

  async cancelRunningQuery(): Promise<void> {
    const running = this.running;
    if (!running) {
      return;
    }
    running.controller.abort();
    if (running.handle) {
      await this.client.cancel(running.handle);
    }
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    for await (const reply of readStatementPartitions(this.client, statement.sql, statement.params)) {
      const { columns, rows } = toResultRows(reply);
      for (let start = 0; start < rows.length; start += batchSize) {
        yield { columns, rows: rows.slice(start, start + batchSize) };
      }
    }
  }

  async enforceReadOnly(): Promise<void> {
    // There is no read-only session; the statements of a read-only connection are checked before they run.
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} LIMIT ${limit};`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = await this.records('SELECT CURRENT_VERSION() AS version');
    return row?.version === undefined ? undefined : String(row.version);
  }

  private information(): string {
    return `${quoteIdentifier(this.kind, this.database ?? '')}.INFORMATION_SCHEMA`;
  }

  private async records(sql: string, params: readonly CellValue[] = []): Promise<Record<string, unknown>[]> {
    const result = await this.read(sql, params, ALL_ROWS);
    return toRecords(result.columns, result.rows);
  }

  // Reads partition after partition until the limit; a cancelled statement rejects with the abort of its request.
  private async read(sql: string, params: readonly CellValue[], maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const running: RunningStatement = { controller: new AbortController() };
    this.running = running;
    const rows: unknown[][] = [];
    let last: SnowflakeReply = {};
    try {
      const options = { signal: running.controller.signal, onHandle: (handle: string) => (running.handle = handle) };
      for await (const reply of readStatementPartitions(this.client, sql, params, options)) {
        last = reply;
        rows.push(...toResultRows(reply).rows);
        if (rows.length > maxRows) {
          break;
        }
      }
    } catch (error) {
      throw running.controller.signal.aborted ? new Error(l10n.t('The query was canceled.')) : error;
    } finally {
      this.running = this.running === running ? undefined : this.running;
    }
    const { columns, columnTypes } = toResultRows(last);
    const stats = last.stats;
    const affectedRows = stats ? (stats.numRowsInserted ?? 0) + (stats.numRowsUpdated ?? 0) + (stats.numRowsDeleted ?? 0) : undefined;
    return { columns, columnTypes, rows: rows.slice(0, maxRows), affectedRows, truncated: rows.length > maxRows, durationMs: Date.now() - startedAt };
  }
}
