import type { Connection, ConnectionConfiguration } from 'tedious';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import { assertExpectedRows } from '../../../../domain/database/rules/assertExpectedRows';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { quoteTable } from '../../../../drivers/catalog/quoteTable';
import { LIST_COLUMNS_SQL, LIST_DATABASES_SQL, LIST_FOREIGN_KEYS_SQL, LIST_INDEXES_SQL, LIST_NAMESPACES_SQL, LIST_TABLES_SQL } from '../constants/sqlserverCatalogQueries';
import type { SqlServerColumnRow, SqlServerForeignKeyRow, SqlServerIndexRow, SqlServerTableRow } from '../model/sqlserverSchemaRows';
import { runSqlServerRequest } from '../requests/runSqlServerRequest';
import { SqlServerRowStream } from '../requests/SqlServerRowStream';
import { toSqlServerSchema } from '../schema/toSqlServerSchema';
import { closeSqlServerConnection } from './closeSqlServerConnection';
import { openSqlServerConnection } from './openSqlServerConnection';
import { runInSqlServerTransaction } from './runInSqlServerTransaction';
import { runInDiscardedTransaction } from './runInDiscardedTransaction';
import { toTediousConfig } from '../config/toTediousConfig';
import { extractServerVersion } from '../../version/extractServerVersion';

const SHOWPLAN_ON_SQL = 'SET SHOWPLAN_ALL ON';
const SERVER_VERSION_SQL = "SELECT CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(128)) AS version";
const SHOWPLAN_OFF_SQL = 'SET SHOWPLAN_ALL OFF';

export class SqlServerAdapter implements DatabaseAdapter {
  private readonly config: ConnectionConfiguration;
  private connection?: Connection;
  // A TDS connection runs one request at a time, so calls on the main connection wait their turn.
  private queue: Promise<unknown> = Promise.resolve();
  private runningQueries = 0;
  private disconnectListener?: () => void;

  constructor(target: ConnectionTarget) {
    this.config = toTediousConfig(target);
  }

  onDisconnect(listener: () => void): void {
    this.disconnectListener = listener;
  }

  async connect(): Promise<void> {
    this.connection = await openSqlServerConnection(this.config);
    this.connection.on('error', () => this.disconnectListener?.());
    this.connection.on('end', () => this.disconnectListener?.());
  }

  async dispose(): Promise<void> {
    if (this.connection) {
      await closeSqlServerConnection(this.connection);
    }
    this.connection = undefined;
  }

  async listDatabases(): Promise<string[]> {
    const rows = await this.readCatalog<{ database_name: string }>(LIST_DATABASES_SQL);
    return rows.map((row) => row.database_name);
  }

  async listNamespaces(): Promise<string[]> {
    const rows = await this.readCatalog<{ schema_name: string }>(LIST_NAMESPACES_SQL);
    return rows.map((row) => row.schema_name);
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    const rows = await this.readCatalog<SqlServerTableRow>(LIST_TABLES_SQL, namespace);
    return toSqlServerSchema(namespace, { tables: rows, columns: [], foreignKeys: [], indexes: [] }).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  async readSchema(namespace: string): Promise<NamespaceSchema> {
    return toSqlServerSchema(namespace, {
      tables: await this.readCatalog<SqlServerTableRow>(LIST_TABLES_SQL, namespace),
      columns: await this.readCatalog<SqlServerColumnRow>(LIST_COLUMNS_SQL, namespace),
      foreignKeys: await this.readCatalog<SqlServerForeignKeyRow>(LIST_FOREIGN_KEYS_SQL, namespace),
      indexes: await this.readCatalog<SqlServerIndexRow>(LIST_INDEXES_SQL, namespace),
    });
  }

  runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    return this.exclusive(async () => {
      const startedAt = Date.now();
      this.runningQueries++;
      try {
        const outcome = await runSqlServerRequest(this.db, { sql, params: [] }, { maxRows, isBatch: true });
        return {
          columns: outcome.columns,
          columnTypes: outcome.columnTypes,
          rows: outcome.rows,
          affectedRows: outcome.columns.length > 0 ? undefined : outcome.rowCount,
          truncated: outcome.truncated,
          durationMs: Date.now() - startedAt,
        };
      } finally {
        this.runningQueries--;
      }
    });
  }

  // T-SQL has no EXPLAIN: with SHOWPLAN_ALL on, the server returns the estimated plan instead of running the statement.
  explain(statement: string, maxRows: number): Promise<QueryResult> {
    return this.exclusive(async () => {
      const startedAt = Date.now();
      await runBatch(this.db, SHOWPLAN_ON_SQL);
      try {
        const outcome = await runSqlServerRequest(this.db, { sql: statement, params: [] }, { maxRows, isBatch: true });
        return { columns: outcome.columns, rows: outcome.rows, truncated: outcome.truncated, durationMs: Date.now() - startedAt };
      } finally {
        await runBatch(this.db, SHOWPLAN_OFF_SQL);
      }
    });
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.exclusive(async () => {
      const startedAt = Date.now();
      const outcome = await runInDiscardedTransaction(this.db, () => runSqlServerRequest(this.db, statement, { isBatch: false, isSingleStatement: true }));
      return { columns: outcome.columns, rows: outcome.rows, truncated: false, durationMs: Date.now() - startedAt };
    });
  }

  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    const connection = await openSqlServerConnection(this.config);
    try {
      return await runInSqlServerTransaction(connection, async () => {
        let affectedRows = 0;
        for (const statement of statements) {
          const { rowCount } = await runSqlServerRequest(connection, statement, { isBatch: false });
          assertExpectedRows(statement, rowCount);
          affectedRows += rowCount;
        }
        return affectedRows;
      });
    } finally {
      await closeSqlServerConnection(connection);
    }
  }

  async cancelRunningQuery(): Promise<void> {
    if (this.runningQueries > 0) {
      this.db.cancel();
    }
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const connection = await openSqlServerConnection(this.config);
    try {
      yield* new SqlServerRowStream(connection, statement, batchSize).batches();
    } finally {
      await closeSqlServerConnection(connection);
    }
  }

  // SQL Server has no read-only session, so read-only connections rely on the checks of the extension.
  async enforceReadOnly(): Promise<void> {
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT TOP (${limit}) * FROM ${quoteTable('sqlserver', table)};`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = await this.readCatalog<{ version: string }>(SERVER_VERSION_SQL);
    return row ? extractServerVersion(row.version) : undefined;
  }

  private async readCatalog<T>(sql: string, namespace?: string): Promise<T[]> {
    const params = namespace === undefined ? [] : [namespace];
    const outcome = await this.exclusive(() => runSqlServerRequest(this.db, { sql, params }, { isBatch: params.length === 0 }));
    return outcome.rows.map((row) => Object.fromEntries(outcome.columns.map((column, index) => [column, row[index]])) as T);
  }

  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    const turn = this.queue.then(work);
    this.queue = turn.catch(() => undefined);
    return turn;
  }

  private get db(): Connection {
    if (!this.connection) {
      throw new Error(l10n.t('SQL Server connection is not open'));
    }
    return this.connection;
  }
}

// SET SHOWPLAN_ALL must be the only statement of its batch.
async function runBatch(connection: Connection, sql: string): Promise<void> {
  await runSqlServerRequest(connection, { sql, params: [] }, { isBatch: true });
}
