import { join } from 'node:path';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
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
import { SqliteWorkerClient } from '../client/SqliteWorkerClient';
import { assertNodeHasSqlite } from '../client/assertNodeHasSqlite';
import { SQLITE_WORKER_FILE } from '../constants/sqliteWorkerFile';
import type { SqliteApplyOutcome, SqliteQueryOutcome } from '../model/SqliteOutcomes';
import { readSqliteSchema } from '../schema/readSqliteSchema';
import { ALL_ROWS } from '../../constants/allRows';

const MAIN_DATABASE = 'main';
const TEMPORARY_DATABASE = 'temp';

// Binary values cross the worker boundary as Uint8Array; the rest of the extension expects Buffers.
function toCell(value: unknown): unknown {
  return value instanceof Uint8Array && !Buffer.isBuffer(value) ? Buffer.from(value) : value;
}

function toRecords(outcome: SqliteQueryOutcome): Record<string, unknown>[] {
  return outcome.rows.map((row) => Object.fromEntries(outcome.columns.map((column, index) => [column, row[index]])));
}

// The database is the file given in the database field of the connection; a file has no session of its own.
export class SqliteAdapter implements DatabaseAdapter {
  private readonly client: SqliteWorkerClient;
  private readonly kind: DriverId;

  constructor(target: ConnectionTarget, workerPath = join(__dirname, SQLITE_WORKER_FILE)) {
    this.kind = target.kind;
    this.client = new SqliteWorkerClient(workerPath, target.database ?? '');
  }

  connect(): Promise<void> {
    assertNodeHasSqlite();
    return this.client.open();
  }

  async dispose(): Promise<void> {
    await this.client.request({ op: 'close' }).catch(() => undefined);
    await this.client.terminate();
  }

  onDisconnect(listener: () => void): void {
    this.client.onUnexpectedExit(listener);
  }

  async listDatabases(): Promise<string[]> {
    return [MAIN_DATABASE];
  }

  async listNamespaces(): Promise<string[]> {
    const rows = toRecords(await this.query('SELECT name FROM pragma_database_list ORDER BY seq', [], ALL_ROWS));
    return rows.map((row) => String(row.name)).filter((name) => name !== TEMPORARY_DATABASE);
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    return (await this.readSchema(namespace)).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readSqliteSchema(async (sql, params) => toRecords(await this.query(sql, params, ALL_ROWS)), this.kind, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.query(sql, [], maxRows);
    return {
      columns: outcome.columns,
      columnTypes: outcome.columnTypes,
      rows: outcome.rows.map((row) => row.map(toCell)),
      affectedRows: outcome.columns.length > 0 ? undefined : outcome.changes,
      truncated: outcome.truncated,
      durationMs: Date.now() - startedAt,
    };
  }

  explain(statement: string, maxRows: number): Promise<QueryResult> {
    return this.runQuery(buildExplain(statement, this.kind), maxRows);
  }

  async queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.query(statement.sql, statement.params, ALL_ROWS);
    return { columns: outcome.columns, rows: outcome.rows.map((row) => row.map(toCell)), truncated: false, durationMs: Date.now() - startedAt };
  }

  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    const requests = statements.map(({ sql, params, expectedRows }) => ({ sql, params, expectedRows }));
    const outcome = await this.client.request<SqliteApplyOutcome>({ op: 'apply', statements: requests });
    if (outcome.mismatch) {
      assertExpectedRows(statements[outcome.mismatch.index], outcome.mismatch.changes);
    }
    return outcome.changes;
  }

  cancelRunningQuery(): Promise<void> {
    return this.client.terminate();
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const sql = statement.sql.trim().replace(/;$/, '');
    for (let offset = 0; ; offset += batchSize) {
      const outcome = await this.query(`SELECT * FROM (${sql}) LIMIT ${batchSize} OFFSET ${offset}`, statement.params, ALL_ROWS);
      if (outcome.rows.length > 0 || offset === 0) {
        yield { columns: outcome.columns, rows: outcome.rows.map((row) => row.map(toCell)) };
      }
      if (outcome.rows.length < batchSize) {
        return;
      }
    }
  }

  enforceReadOnly(): Promise<void> {
    return this.client.makeReadOnly();
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} LIMIT ${limit};`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = toRecords(await this.query('SELECT sqlite_version() AS version', [], 1));
    return row ? String(row.version) : undefined;
  }

  private query(sql: string, params: readonly CellValue[], maxRows: number): Promise<SqliteQueryOutcome> {
    return this.client.request<SqliteQueryOutcome>({ op: 'query', sql, params, maxRows });
  }
}
