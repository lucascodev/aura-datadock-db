import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import { assertExpectedRows } from '../../../../domain/database/rules/assertExpectedRows';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { buildExplain } from '../../../../application/query/analysis/statements/buildExplain';
import { quoteTable } from '../../../../drivers/catalog/quoteTable';
import { ALL_ROWS } from '../../constants/allRows';
import { ClickHouseClient } from '../client/ClickHouseClient';
import { toClickHouseEndpoint } from '../config/toClickHouseEndpoint';
import type { ClickHouseOutcome } from '../model/ClickHouseOutcome';
import { readClickHouseSchema } from '../schema/readClickHouseSchema';

const LIST_DATABASES_SQL = "SELECT name FROM system.databases WHERE name NOT IN ('system', 'INFORMATION_SCHEMA', 'information_schema') ORDER BY name";

function toRecords(outcome: ClickHouseOutcome): Record<string, unknown>[] {
  return outcome.rows.map((row) => Object.fromEntries(outcome.columns.map((column, index) => [column, row[index]])));
}

// Databases are the namespaces, as in MySQL. Each request stands alone over HTTP, and a read-only connection adds
// readonly=2 to every request, which ClickHouse itself enforces.
export class ClickHouseAdapter implements DatabaseAdapter {
  private readonly client: ClickHouseClient;
  private readonly kind: DriverId;

  constructor(target: ConnectionTarget) {
    this.kind = target.kind;
    this.client = new ClickHouseClient(toClickHouseEndpoint(target));
  }

  async connect(): Promise<void> {
    await this.client.execute('SELECT 1', [], 1);
  }

  dispose(): Promise<void> {
    return this.client.cancel();
  }

  onDisconnect(): void {
    // Each request stands alone, so there is no connection to lose.
  }

  listDatabases(): Promise<string[]> {
    return this.listNamespaces();
  }

  async listNamespaces(): Promise<string[]> {
    return (await this.client.execute(LIST_DATABASES_SQL, [], ALL_ROWS)).rows.map((row) => String(row[0]));
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    return (await this.readSchema(namespace)).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readClickHouseSchema(async (sql, params) => toRecords(await this.client.execute(sql, params, ALL_ROWS)), this.kind, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.client.execute(sql, [], maxRows);
    return {
      columns: outcome.columns,
      columnTypes: outcome.columnTypes,
      rows: outcome.rows,
      affectedRows: outcome.columns.length > 0 ? undefined : outcome.writtenRows,
      truncated: outcome.truncated,
      durationMs: Date.now() - startedAt,
    };
  }

  explain(statement: string, maxRows: number): Promise<QueryResult> {
    return this.runQuery(buildExplain(statement, this.kind), maxRows);
  }

  async queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.client.execute(statement.sql, statement.params, ALL_ROWS);
    return { columns: outcome.columns, columnTypes: outcome.columnTypes, rows: outcome.rows, truncated: false, durationMs: Date.now() - startedAt };
  }

  // ClickHouse has no transactions: each statement runs on its own.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    let total = 0;
    for (const statement of statements) {
      const written = (await this.client.execute(statement.sql, statement.params, ALL_ROWS)).writtenRows ?? 0;
      assertExpectedRows(statement, written);
      total += written;
    }
    return total;
  }

  cancelRunningQuery(): Promise<void> {
    return this.client.cancel();
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    for await (const batch of this.client.batches(statement.sql, statement.params, batchSize)) {
      yield { columns: batch.columns, rows: batch.rows };
    }
  }

  async enforceReadOnly(): Promise<void> {
    this.client.makeReadOnly();
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} LIMIT ${limit};`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = (await this.client.execute('SELECT version()', [], 1)).rows;
    return row ? String(row[0]) : undefined;
  }
}
