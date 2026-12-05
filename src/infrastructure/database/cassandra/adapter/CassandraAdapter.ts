import { Client, type types } from 'cassandra-driver';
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
import { quoteTable } from '../../../../drivers/catalog/quoteTable';
import { toCassandraClientOptions } from '../config/toCassandraClientOptions';
import type { CassandraFlavor } from '../model/CassandraFlavor';
import { matchParameterColumns } from '../params/matchParameterColumns';
import { toCassandraValue } from '../params/toCassandraValue';
import { readCassandraSchema } from '../schema/readCassandraSchema';
import { toCqlTypeName } from '../values/toCqlTypeName';
import { toDisplayValue } from '../values/toDisplayValue';
import { runCassandraGuarded } from './runCassandraGuarded';
import { withRowCheck } from './withRowCheck';

const LIST_KEYSPACES_CQL = 'SELECT keyspace_name FROM system_schema.keyspaces';
const CLUSTER_NAME_CQL = 'SELECT cluster_name FROM system.local';
// Keyspaces of the server itself: system, system_auth, system_schema and the like.
const SYSTEM_KEYSPACE = /^system/;
const MAX_PAGE_SIZE = 5000;
const VERSION = /^\d+(\.\d+)+/;

interface Outcome {
  readonly columns: string[];
  readonly columnTypes: string[];
  readonly rows: unknown[][];
  readonly truncated: boolean;
}

// Keyspaces are the namespaces. CQL has no transactions, no OFFSET and no cancellation on the server: a save runs
// statement by statement, pages read the rows before them, and cancelling stops reading further pages.
export class CassandraAdapter implements DatabaseAdapter {
  private readonly client: Client;
  private readonly kind: DriverId;
  private isCanceled = false;

  constructor(
    target: ConnectionTarget,
    private readonly flavor: CassandraFlavor,
  ) {
    this.kind = target.kind;
    this.client = new Client(toCassandraClientOptions(target));
  }

  connect(): Promise<void> {
    return runCassandraGuarded('', () => this.client.connect());
  }

  dispose(): Promise<void> {
    return this.client.shutdown();
  }

  onDisconnect(): void {
    // The driver reconnects to the nodes on its own and fails a query only when none answers.
  }

  async listDatabases(): Promise<string[]> {
    return (await this.read(CLUSTER_NAME_CQL, [], 1)).rows.map((row) => String(row[0]));
  }

  async listNamespaces(): Promise<string[]> {
    const names = (await this.read(LIST_KEYSPACES_CQL, [], Number.MAX_SAFE_INTEGER)).rows.map((row) => String(row[0]));
    return names.filter((name) => !SYSTEM_KEYSPACE.test(name) && !this.flavor.hiddenKeyspaces.includes(name)).sort();
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    return (await this.readSchema(namespace)).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readCassandraSchema(async (cql, params) => {
      const result = await runCassandraGuarded(cql, () => this.client.execute(cql, [...params], { prepare: true }));
      return result.rows.map((row) => Object.fromEntries(result.columns.map(({ name }) => [name, row.get(name)])));
    }, this.kind, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.read(sql, [], maxRows);
    return { ...outcome, durationMs: Date.now() - startedAt };
  }

  explain(): Promise<QueryResult> {
    return Promise.reject(new Error(l10n.t('{0} cannot show the plan of a query here.', this.kind === 'scylladb' ? 'ScyllaDB' : 'Cassandra')));
  }

  async queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.read(statement.sql, statement.params, Number.MAX_SAFE_INTEGER);
    const rows = outcome.rows.slice(statement.skipRows ?? 0);
    return { columns: outcome.columns, columnTypes: outcome.columnTypes, rows, truncated: false, durationMs: Date.now() - startedAt };
  }

  // Each statement runs on its own, as CQL has no transaction; the row check stops the save at the first row
  // that is not as it was read.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    let total = 0;
    for (const statement of statements) {
      const cql = withRowCheck(statement);
      const result = await runCassandraGuarded(cql, async () => this.client.execute(cql, await this.typedParams(statement.sql, statement.params), { prepare: true }));
      const changed = statement.expectedRows === undefined ? 0 : Number(result.wasApplied());
      assertExpectedRows(statement, statement.expectedRows === undefined ? 0 : changed);
      total += changed;
    }
    return total;
  }

  async cancelRunningQuery(): Promise<void> {
    this.isCanceled = true;
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const params = await this.typedParams(statement.sql, statement.params);
    let pageState: string | undefined;
    do {
      const result: types.ResultSet = await runCassandraGuarded(statement.sql, () => this.client.execute(statement.sql, params, { prepare: params.length > 0, fetchSize: Math.min(batchSize, MAX_PAGE_SIZE), pageState }));
      yield { columns: (result.columns ?? []).map((column) => column.name), rows: result.rows.map((row) => row.values().map(toDisplayValue)) };
      pageState = result.pageState ?? undefined;
    } while (pageState);
  }

  async enforceReadOnly(): Promise<void> {
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} LIMIT ${limit};`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = (await this.read(this.flavor.serverVersionSql, [], 1)).rows;
    // ScyllaDB adds the build after the version, as in 2026.4.0-0.20261123.094008fc13e0.
    return row ? (VERSION.exec(String(row[0]))?.[0] ?? String(row[0])) : undefined;
  }

  // Reads page after page until the limit, since the driver returns one page per request.
  private async read(cql: string, params: readonly CellValue[], maxRows: number): Promise<Outcome> {
    const typed = await this.typedParams(cql, params);
    const rows: unknown[][] = [];
    let columns: types.ResultSet['columns'] = [];
    let pageState: string | undefined;
    this.isCanceled = false;
    do {
      const result: types.ResultSet = await runCassandraGuarded(cql, () => this.client.execute(cql, typed, { prepare: typed.length > 0, fetchSize: Math.min(maxRows + 1, MAX_PAGE_SIZE), pageState }));
      columns = result.columns ?? columns;
      rows.push(...(result.rows ?? []).map((row) => row.values().map(toDisplayValue)));
      pageState = result.pageState ?? undefined;
    } while (pageState && rows.length <= maxRows && !this.isCanceled);
    if (this.isCanceled) {
      throw new Error(l10n.t('The query was canceled.'));
    }
    return { columns: (columns ?? []).map((column) => column.name), columnTypes: (columns ?? []).map((column) => toCqlTypeName(column.type)), rows: rows.slice(0, maxRows), truncated: rows.length > maxRows };
  }

  // Values are matched to their columns and turned into the CQL type of each, as a prepared statement requires.
  private async typedParams(cql: string, params: readonly CellValue[]): Promise<unknown[]> {
    if (params.length === 0) {
      return [];
    }
    const match = matchParameterColumns(cql);
    const table = match ? await this.client.metadata.getTable(match.keyspace, match.table) : undefined;
    if (!match || !table || match.columns.length !== params.length) {
      return [...params];
    }
    return params.map((value, index) => toCassandraValue(value, table.columnsByName[match.columns[index]]?.type));
  }
}
