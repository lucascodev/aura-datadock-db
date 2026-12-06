import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { AdapterContext } from '../../../../domain/database/model/AdapterContext';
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
import { ALL_ROWS } from '../../constants/allRows';
import { CONNECT_TIMEOUT_MS } from '../../constants/connectTimeout';
import { MS_PER_SECOND } from '../../constants/msPerSecond';
import { toDb2ConnectionString } from '../config/toDb2ConnectionString';
import { LIST_DB2_SCHEMAS_SQL, LIST_DB2_TABLES_SQL } from '../constants/db2CatalogQueries';
import type { Db2Outcome } from '../model/Db2Outcome';
import type { IbmDbConnection, IbmDbModule, IbmDbStatement } from '../model/IbmDbModule';
import { readDb2Schema } from '../schema/readDb2Schema';
import { FETCH_AS_ARRAYS } from '../constants/fetchAsArrays';
import { readDb2Rows } from './readDb2Rows';
import { returnsRows } from './returnsRows';

const IBM_DB_PACKAGE = 'ibm_db';
const CURRENT_DATABASE_SQL = 'SELECT CURRENT SERVER FROM SYSIBM.SYSDUMMY1';
const VERSION_SQL = 'SELECT SERVICE_LEVEL FROM SYSIBMADM.ENV_INST_INFO';

// Db2 is reached with ibm_db, the library of IBM over its CLI driver, both downloaded on first use. Schemas are the
// namespaces of the database the connection names. Db2 has no read-only session, so a read-only connection is
// protected by the extension alone; cancelling asks the CLI driver to stop the statement on the server.
export class Db2Adapter implements DatabaseAdapter {
  private readonly kind: DriverId;
  private connection?: IbmDbConnection;
  private running?: IbmDbStatement;
  private isCancelling = false;

  constructor(
    private readonly target: ConnectionTarget,
    private readonly context: AdapterContext,
  ) {
    this.kind = target.kind;
  }

  async connect(): Promise<void> {
    const ibmdb = (await this.context.driverPackages.load(IBM_DB_PACKAGE)) as IbmDbModule;
    this.connection = await ibmdb.open(toDb2ConnectionString(this.target), { connectTimeout: CONNECT_TIMEOUT_MS / MS_PER_SECOND });
  }

  async dispose(): Promise<void> {
    await this.connection?.close();
    this.connection = undefined;
  }

  onDisconnect(): void {
    // The CLI driver reports a lost connection on the next statement, which then fails with the reason.
  }

  async listDatabases(): Promise<string[]> {
    return (await this.run(CURRENT_DATABASE_SQL, [], ALL_ROWS)).rows.map((row) => String(row[0]).trim());
  }

  async listNamespaces(): Promise<string[]> {
    return (await this.run(LIST_DB2_SCHEMAS_SQL, [], ALL_ROWS)).rows.map((row) => String(row[0]).trim());
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    const { rows } = await this.run(LIST_DB2_TABLES_SQL, [namespace], ALL_ROWS);
    return rows.map((row) => ({ namespace, name: String(row[0]), kind: row[1] === 'view' ? 'view' : 'table' }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readDb2Schema(async (sql, params) => {
      const { columns, rows } = await this.run(sql, params, ALL_ROWS);
      return rows.map((row) => Object.fromEntries(columns.map((column, index) => [column, row[index]])));
    }, this.kind, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    return this.toResult(sql, [], maxRows);
  }

  explain(): Promise<QueryResult> {
    return Promise.reject(new Error(l10n.t('Db2 shows plans only through explain tables, which this connection does not create.')));
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.toResult(statement.sql, statement.params, ALL_ROWS);
  }

  // A save is one transaction, committed only when every statement changed the rows it expected.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    const connection = this.requireConnection();
    await connection.beginTransaction();
    try {
      let total = 0;
      for (const statement of statements) {
        const changed = (await this.run(statement.sql, statement.params, 0)).affectedRows ?? 0;
        assertExpectedRows(statement, changed);
        total += changed;
      }
      await connection.commitTransaction();
      return total;
    } catch (error) {
      await connection.rollbackTransaction();
      throw error;
    }
  }

  async cancelRunningQuery(): Promise<void> {
    if (!this.running || !this.connection) {
      return;
    }
    this.isCancelling = true;
    await this.connection.cancel(this.running);
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const prepared = await this.requireConnection().prepare(statement.sql);
    const result = await prepared.execute([...statement.params]);
    try {
      const columns = (result.getColumnMetadataSync() ?? []).map((column) => column.SQL_DESC_NAME);
      for (let rows = await result.fetchN(batchSize, FETCH_AS_ARRAYS); rows.length > 0; rows = await result.fetchN(batchSize, FETCH_AS_ARRAYS)) {
        yield { columns, rows };
      }
    } finally {
      result.closeSync();
      prepared.closeSync();
    }
  }

  async enforceReadOnly(): Promise<void> {
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} FETCH FIRST ${limit} ROWS ONLY`;
  }

  async readServerVersion(): Promise<string | undefined> {
    const [row] = (await this.run(VERSION_SQL, [], 1)).rows;
    return row?.[0] === undefined ? undefined : String(row[0]).trim();
  }

  private async toResult(sql: string, params: readonly CellValue[], maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    return { ...(await this.run(sql, params, maxRows)), durationMs: Date.now() - startedAt };
  }

  // A statement cut short by cancelling fails with an error of the CLI driver, which is reported as cancelled.
  private async run(sql: string, params: readonly CellValue[], maxRows: number): Promise<Db2Outcome> {
    const statement = await this.requireConnection().prepare(sql);
    this.running = statement;
    try {
      if (!returnsRows(sql)) {
        return { columns: [], columnTypes: [], rows: [], truncated: false, affectedRows: await statement.executeNonQuery([...params]) };
      }
      return await readDb2Rows(await statement.execute([...params]), maxRows);
    } catch (error) {
      throw this.isCancelling ? new Error(l10n.t('The query was canceled.')) : error;
    } finally {
      this.running = undefined;
      this.isCancelling = false;
      statement.closeSync();
    }
  }

  private requireConnection(): IbmDbConnection {
    if (!this.connection) {
      throw new Error('The Db2 connection is not open');
    }
    return this.connection;
  }
}
