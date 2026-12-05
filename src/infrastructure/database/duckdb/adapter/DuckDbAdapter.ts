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
import { ALL_ROWS } from '../../constants/allRows';
import { DuckDbInstances } from '../instances/DuckDbInstances';
import type { DuckDbConnection, DuckDbInstance, DuckDbModule, DuckDbValueConverter } from '../model/DuckDbModule';
import { readDuckDbSchema } from '../schema/readDuckDbSchema';
import { createDuckDbConverter } from '../values/createDuckDbConverter';
import { runGuarded } from './runGuarded';
import { streamDuckDbRows } from './streamDuckDbRows';

const DUCKDB_PACKAGE = 'duckdb';
// DuckDB marks main as internal too, so the system schemas are left out by name.
const LIST_NAMESPACES_SQL =
  "SELECT schema_name FROM duckdb_schemas() WHERE database_name = current_database() AND schema_name NOT IN ('information_schema', 'pg_catalog') ORDER BY schema_name";

// Shared by every adapter of the process, since DuckDB opens a file only once per process.
const instances = new DuckDbInstances();

interface Session {
  readonly duckdb: DuckDbModule;
  readonly instance: DuckDbInstance;
  readonly connection: DuckDbConnection;
  readonly converter: DuckDbValueConverter;
}

interface Outcome {
  readonly columns: string[];
  readonly columnTypes: string[];
  readonly rows: unknown[][];
  readonly truncated: boolean;
  readonly rowsChanged?: number;
}

// DuckDB runs inside the extension, from the library downloaded on first use. Its queries run off the main thread
// and are cancelled with interrupt. A read-only connection opens the file in READ_ONLY mode, which DuckDB enforces.
export class DuckDbAdapter implements DatabaseAdapter {
  private readonly kind: DriverId;
  private readonly path: string;
  private isReadOnly: boolean;
  private session?: Session;
  // A DuckDB connection runs one query at a time, so the calls of the tree, the editor and the table screen wait.
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    target: ConnectionTarget,
    private readonly context: AdapterContext,
  ) {
    this.kind = target.kind;
    this.path = target.database ?? '';
    this.isReadOnly = target.isReadOnly;
  }

  async connect(): Promise<void> {
    const duckdb = (await this.context.driverPackages.load(DUCKDB_PACKAGE)) as DuckDbModule;
    const instance = await instances.acquire(duckdb, this.path, this.isReadOnly);
    this.session = { duckdb, instance, connection: await instance.connect(), converter: createDuckDbConverter(duckdb) };
  }

  async dispose(): Promise<void> {
    if (!this.session) {
      return;
    }
    this.session.connection.closeSync();
    this.session = undefined;
    instances.release(this.path, this.isReadOnly);
  }

  onDisconnect(): void {
    // The database lives in this process, so there is no connection to lose.
  }

  async listDatabases(): Promise<string[]> {
    return (await this.execute('SELECT current_database()', [], 1)).rows.map((row) => String(row[0]));
  }

  async listNamespaces(): Promise<string[]> {
    return (await this.execute(LIST_NAMESPACES_SQL, [], ALL_ROWS)).rows.map((row) => String(row[0]));
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    return (await this.readSchema(namespace)).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readDuckDbSchema(async (sql, params) => {
      const outcome = await this.execute(sql, params, ALL_ROWS);
      return outcome.rows.map((row) => Object.fromEntries(outcome.columns.map((column, index) => [column, row[index]])));
    }, this.kind, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.execute(sql, [], maxRows);
    const hasRows = outcome.rowsChanged === undefined;
    return {
      columns: hasRows ? outcome.columns : [],
      columnTypes: hasRows ? outcome.columnTypes : [],
      rows: hasRows ? outcome.rows : [],
      affectedRows: outcome.rowsChanged,
      truncated: outcome.truncated,
      durationMs: Date.now() - startedAt,
    };
  }

  explain(statement: string, maxRows: number): Promise<QueryResult> {
    return this.runQuery(buildExplain(statement, this.kind), maxRows);
  }

  async queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    const startedAt = Date.now();
    const outcome = await this.execute(statement.sql, statement.params, ALL_ROWS);
    return { columns: outcome.columns, columnTypes: outcome.columnTypes, rows: outcome.rows, truncated: false, durationMs: Date.now() - startedAt };
  }

  // A save runs in one transaction and stops at the first statement that changes an unexpected number of rows.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    await this.execute('BEGIN TRANSACTION', [], 0);
    try {
      let total = 0;
      for (const statement of statements) {
        const changed = (await this.execute(statement.sql, statement.params, 0)).rowsChanged ?? 0;
        assertExpectedRows(statement, changed);
        total += changed;
      }
      await this.execute('COMMIT', [], 0);
      return total;
    } catch (error) {
      await this.execute('ROLLBACK', [], 0);
      throw error;
    }
  }

  async cancelRunningQuery(): Promise<void> {
    this.session?.connection.interrupt();
  }

  // An export reads on a connection of its own, so the other queries do not wait for it to end.
  async *streamRows(statement: ParameterizedStatement): AsyncIterable<RowBatch> {
    const { instance, converter } = this.requireSession();
    const connection = await instance.connect();
    try {
      yield* streamDuckDbRows(connection, converter, statement);
    } finally {
      connection.closeSync();
    }
  }

  // DuckDB fixes the access mode when the file opens, so a connection made read-only opens the file again.
  async enforceReadOnly(): Promise<void> {
    if (this.isReadOnly) {
      return;
    }
    await this.dispose();
    this.isReadOnly = true;
    await this.connect();
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} LIMIT ${limit};`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = (await this.execute('SELECT version()', [], 1)).rows;
    return row ? String(row[0]).replace(/^v/, '') : undefined;
  }

  private execute(sql: string, params: readonly CellValue[], maxRows: number): Promise<Outcome> {
    const run = this.queue.then(() => this.executeNow(sql, params, maxRows));
    // The queue only orders the calls; each caller still gets its own failure.
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async executeNow(sql: string, params: readonly CellValue[], maxRows: number): Promise<Outcome> {
    const { duckdb, connection, converter } = this.requireSession();
    const reader = await runGuarded(sql, () => connection.streamAndReadUntil(sql, maxRows + 1, [...params]));
    // The rows past the limit are never read; closing the result frees the connection for the next query.
    reader.closeSync();
    const rows = reader.convertRows(converter);
    const changesRows = reader.returnType === duckdb.ResultReturnType.CHANGED_ROWS;
    return {
      columns: reader.columnNames(),
      columnTypes: reader.columnTypes().map((type) => type.toString()),
      rows: rows.slice(0, maxRows),
      truncated: rows.length > maxRows,
      rowsChanged: changesRows ? reader.rowsChanged : undefined,
    };
  }

  private requireSession(): Session {
    if (!this.session) {
      throw new Error('The DuckDB connection is not open');
    }
    return this.session;
  }
}
