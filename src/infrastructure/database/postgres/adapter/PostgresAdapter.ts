import { Client, types, type ClientConfig, type CustomTypesConfig, type FieldDef } from 'pg';
import Cursor from 'pg-cursor';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import { type CellValue, type ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import { assertExpectedRows } from '../../../../domain/database/rules/assertExpectedRows';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { quoteTable } from '../../../../drivers/catalog/quoteTable';
import { LIST_COLUMNS_SQL, LIST_CONSTRAINTS_SQL, LIST_DATABASES_SQL, LIST_INDEXES_SQL, LIST_NAMESPACES_SQL, LIST_TABLES_SQL } from '../constants/postgresCatalogQueries';
import type { PostgresColumnRow, PostgresConstraintRow, PostgresIndexRow, PostgresTableRow } from '../model/postgresSchemaRows';
import { toPostgresSsl } from './toPostgresSsl';
import { isViewRelation } from './isViewRelation';
import { toPostgresSchema } from './toPostgresSchema';
import { PostgresReadOnlySession } from './PostgresReadOnlySession';
import { CONNECT_TIMEOUT_MS } from '../../constants/connectTimeout';
import { buildExplain } from '../../../../application/query/analysis/statements/buildExplain';
import { APPLICATION_NAME } from '../../constants/applicationName';
import type { PostgresFlavor } from '../model/PostgresFlavor';
import { POSTGRES_TYPE_NAMES } from '../constants/postgresTypeNames';
import { extractServerVersion } from '../../version/extractServerVersion';

const RAW_TEXT_TYPE_IDS = new Set<number>([types.builtins.DATE, types.builtins.TIMESTAMP, types.builtins.TIMESTAMPTZ]);

const SINGLE_STATEMENT_PROTOCOL = { queryMode: 'extended' };

const rawDateTypes: CustomTypesConfig = {
  getTypeParser: ((id: number, format?: 'text' | 'binary') =>
    RAW_TEXT_TYPE_IDS.has(id) ? (value: string) => value : types.getTypeParser(id, format as 'text')) as CustomTypesConfig['getTypeParser'],
};

const rawTextTypes: CustomTypesConfig = {
  getTypeParser: (() => (value: string) => value) as CustomTypesConfig['getTypeParser'],
};

export class PostgresAdapter implements DatabaseAdapter {
  private readonly clientConfig: ClientConfig;
  private readonly client: Client;
  private readonly flavor: PostgresFlavor;
  private readonly kind: DriverId;
  private sessionId?: unknown;
  private runningQueries = 0;
  private readonly readOnly: PostgresReadOnlySession;
  private disconnectListener?: () => void;

  constructor(target: ConnectionTarget, flavor: PostgresFlavor) {
    this.flavor = flavor;
    this.kind = target.kind;
    this.clientConfig = {
      host: target.host,
      port: target.port,
      user: target.user,
      password: target.password,
      database: target.database,
      connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
      application_name: APPLICATION_NAME,
      types: rawDateTypes,
      ssl: toPostgresSsl(target.tls),
      keepAlive: true,
    };
    this.client = new Client(this.clientConfig);
    this.readOnly = new PostgresReadOnlySession(this.client);
    this.client.on('error', () => this.disconnectListener?.());
    this.client.on('end', () => this.disconnectListener?.());
  }

  onDisconnect(listener: () => void): void {
    this.disconnectListener = listener;
  }

  async connect(): Promise<void> {
    await this.client.connect();
    const result = await this.client.query<{ session_id: unknown }>(this.flavor.sessionIdSql);
    this.sessionId = result.rows[0].session_id;
  }

  async dispose(): Promise<void> {
    await this.client.end();
  }

  async listDatabases(): Promise<string[]> {
    const result = await this.client.query<{ database_name: string }>(this.flavor.catalog?.listDatabasesSql ?? LIST_DATABASES_SQL);
    return result.rows.map((row) => row.database_name);
  }

  async listNamespaces(): Promise<string[]> {
    const result = await this.client.query<{ schema_name: string }>(LIST_NAMESPACES_SQL);
    const hidden = this.flavor.hiddenNamespacePrefixes ?? [];
    return result.rows.map((row) => row.schema_name).filter((name) => !hidden.some((prefix) => name.startsWith(prefix)));
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    const result = await this.client.query<PostgresTableRow>(LIST_TABLES_SQL, [namespace]);
    return result.rows.map((row) => ({
      namespace,
      name: row.table_name,
      kind: isViewRelation(row.relation_kind) ? 'view' : 'table',
    }));
  }

  async readSchema(namespace: string): Promise<NamespaceSchema> {
    const tables = await this.client.query<PostgresTableRow>(LIST_TABLES_SQL, [namespace]);
    const columns = await this.client.query<PostgresColumnRow>(this.flavor.catalog?.listColumnsSql ?? LIST_COLUMNS_SQL, [namespace]);
    const constraints = await this.client.query<PostgresConstraintRow>(LIST_CONSTRAINTS_SQL, [namespace]);
    const indexes = await this.client.query<PostgresIndexRow>(this.flavor.catalog?.listIndexesSql ?? LIST_INDEXES_SQL, [namespace]);

    return toPostgresSchema(namespace, {
      tables: tables.rows,
      columns: columns.rows,
      constraints: constraints.rows,
      indexes: indexes.rows,
    });
  }

  runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    return this.readOnly.read(() => this.readThroughCursor(sql, maxRows));
  }

  private async readThroughCursor(sql: string, maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const cursor = this.client.query(createArrayCursor(sql));
    this.runningQueries++;

    try {
      const { rows, fields, rowCount } = await readBatch(cursor, maxRows + 1);
      await cursor.close();
      const columns = fields.map((field) => field.name);

      return {
        columns,
        columnTypes: fields.map((field) => POSTGRES_TYPE_NAMES[field.dataTypeID]),
        rows: rows.slice(0, maxRows),
        affectedRows: columns.length > 0 ? undefined : (rowCount ?? undefined),
        truncated: rows.length > maxRows,
        durationMs: Date.now() - startedAt,
      };
    } finally {
      this.runningQueries--;
    }
  }

  explain(statement: string, maxRows: number): Promise<QueryResult> {
    return this.runQuery(buildExplain(statement, this.kind), maxRows);
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.readOnly.read(() => this.readPage(statement));
  }

  private async readPage(statement: ParameterizedStatement): Promise<QueryResult> {
    const startedAt = Date.now();
    const result = await this.client.query<unknown[]>({
      text: statement.sql,
      values: [...statement.params],
      rowMode: 'array',
      types: rawTextTypes,
      ...SINGLE_STATEMENT_PROTOCOL,
    });
    return {
      columns: result.fields.map((field) => field.name),
      rows: result.rows,
      truncated: false,
      durationMs: Date.now() - startedAt,
    };
  }

  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    const client = this.createDedicatedClient();
    await client.connect();
    try {
      await this.readOnly.protectSession(client);
      await client.query('BEGIN');
      const affectedRows = await runInOrder(client, statements);
      await client.query('COMMIT');
      return affectedRows;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      await client.end();
    }
  }

  async cancelRunningQuery(): Promise<void> {
    if (this.runningQueries === 0 || this.sessionId === undefined) {
      return;
    }
    const canceller = this.createDedicatedClient();
    await canceller.connect();
    try {
      await canceller.query(this.flavor.cancelSessionSql, [this.sessionId]);
    } finally {
      await canceller.end();
    }
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const client = this.createDedicatedClient();
    await client.connect();
    await this.readOnly.protectTransaction(client);
    const cursor = client.query(createArrayCursor(statement.sql, statement.params));

    try {
      let batch = await readBatch(cursor, batchSize);
      const columns = batch.fields.map((field) => field.name);
      yield { columns, rows: batch.rows };

      while (batch.rows.length === batchSize) {
        batch = await readBatch(cursor, batchSize);
        yield { columns, rows: batch.rows };
      }
    } finally {
      await cursor.close();
      await client.end();
    }
  }

  enforceReadOnly(): Promise<void> {
    return this.flavor.hasReadOnlySession === false ? Promise.resolve() : this.readOnly.enable();
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable('postgres', table)} LIMIT ${limit};`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const result = await this.client.query<{ version: string }>('SELECT version() AS version');
    return extractServerVersion(result.rows[0]?.version ?? '');
  }

  private createDedicatedClient(): Client {
    const client = new Client(this.clientConfig);
    client.on('error', ignoreDropOutsideQuery);
    return client;
  }
}

function ignoreDropOutsideQuery(): void {
  return undefined;
}

async function runInOrder(client: Client, statements: readonly ParameterizedStatement[]): Promise<number> {
  let affectedRows = 0;
  for (const statement of statements) {
    const result = await client.query({ text: statement.sql, values: [...statement.params], ...SINGLE_STATEMENT_PROTOCOL });
    assertExpectedRows(statement, result.rowCount ?? 0);
    affectedRows += result.rowCount ?? 0;
  }
  return affectedRows;
}

interface CursorBatch {
  readonly rows: unknown[][];
  readonly fields: readonly FieldDef[];
  readonly rowCount: number | null;
}

function createArrayCursor(sql: string, params: readonly CellValue[] = []): Cursor<unknown[]> {
  return new Cursor<unknown[]>(sql, [...params], { rowMode: 'array', types: rawDateTypes });
}

function readBatch(cursor: Cursor<unknown[]>, size: number): Promise<CursorBatch> {
  return new Promise((resolve, reject) => {
    cursor.read(size, (error, rows, result) => {
      if (error) {
        reject(error);
        return;
      }
      resolve({ rows, fields: result.fields ?? [], rowCount: result.rowCount });
    });
  });
}
