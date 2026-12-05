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
import { quoteIdentifier } from '../../../../drivers/catalog/quoteIdentifier';
import { quoteTable } from '../../../../drivers/catalog/quoteTable';
import { TrinoClient } from '../client/TrinoClient';
import { toTrinoEndpoint } from '../config/toTrinoEndpoint';
import type { TrinoOutcome } from '../model/TrinoOutcome';
import { readTrinoSchema } from '../schema/readTrinoSchema';
import { bindTrinoParameters } from './bindTrinoParameters';
import { toTrinoRows } from './toTrinoRows';
import { ALL_ROWS } from '../../constants/allRows';

const HIDDEN_SCHEMA = 'information_schema';

function toRecords(outcome: TrinoOutcome): Record<string, unknown>[] {
  return outcome.rows.map((row) => Object.fromEntries(outcome.columns.map((column, index) => [column, row[index]])));
}

// The database of a connection is a Trino catalog, and its schemas are the namespaces. Trino keeps no session
// between requests and has no read-only mode, so a read-only connection is protected by the extension alone.
export class TrinoAdapter implements DatabaseAdapter {
  private readonly client: TrinoClient;
  private readonly kind: DriverId;
  private readonly catalog?: string;

  constructor(target: ConnectionTarget) {
    this.kind = target.kind;
    this.catalog = target.database || undefined;
    this.client = new TrinoClient(toTrinoEndpoint(target), this.catalog);
  }

  async connect(): Promise<void> {
    await this.client.execute('SELECT 1', 1);
  }

  dispose(): Promise<void> {
    return this.client.cancel();
  }

  onDisconnect(): void {
    // Each request stands alone, so there is no connection to lose.
  }

  async listDatabases(): Promise<string[]> {
    return (await this.client.execute('SHOW CATALOGS', ALL_ROWS)).rows.map((row) => String(row[0]));
  }

  async listNamespaces(): Promise<string[]> {
    if (!this.catalog) {
      return [];
    }
    const outcome = await this.client.execute(`SHOW SCHEMAS FROM ${quoteIdentifier(this.kind, this.catalog)}`, ALL_ROWS);
    return outcome.rows.map((row) => String(row[0])).filter((name) => name !== HIDDEN_SCHEMA);
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    return (await this.readSchema(namespace)).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  async readSchema(namespace: string): Promise<NamespaceSchema> {
    if (!this.catalog) {
      return { kind: this.kind, namespace, tables: [] };
    }
    return readTrinoSchema(async (sql) => toRecords(await this.client.execute(sql, ALL_ROWS)), this.kind, this.catalog, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.client.execute(sql, maxRows);
    return {
      columns: outcome.columns,
      columnTypes: outcome.columnTypes,
      rows: toTrinoRows(this.kind, outcome),
      affectedRows: outcome.columns.length > 0 ? undefined : outcome.updateCount,
      truncated: outcome.truncated,
      durationMs: Date.now() - startedAt,
    };
  }

  explain(statement: string, maxRows: number): Promise<QueryResult> {
    return this.runQuery(buildExplain(statement, this.kind), maxRows);
  }

  async queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.client.execute(bindTrinoParameters(this.kind, statement.sql, statement.params), ALL_ROWS);
    return { columns: outcome.columns, columnTypes: outcome.columnTypes, rows: toTrinoRows(this.kind, outcome), truncated: false, durationMs: Date.now() - startedAt };
  }

  // Trino runs each statement on its own, without a transaction around them.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    let total = 0;
    for (const statement of statements) {
      const changed = (await this.client.execute(bindTrinoParameters(this.kind, statement.sql, statement.params), ALL_ROWS)).updateCount ?? 0;
      assertExpectedRows(statement, changed);
      total += changed;
    }
    return total;
  }

  cancelRunningQuery(): Promise<void> {
    return this.client.cancel();
  }

  async *streamRows(statement: ParameterizedStatement): AsyncIterable<RowBatch> {
    for await (const page of this.client.batches(bindTrinoParameters(this.kind, statement.sql, statement.params))) {
      yield { columns: page.columns, rows: toTrinoRows(this.kind, page) };
    }
  }

  async enforceReadOnly(): Promise<void> {
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} LIMIT ${limit};`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = (await this.client.execute('SELECT version()', 1)).rows;
    return row ? String(row[0]) : undefined;
  }
}
