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
import { BigQueryClient } from '../client/BigQueryClient';
import { toBigQueryEndpoint } from '../config/toBigQueryEndpoint';
import type { BigQueryQueryReply } from '../model/BigQueryQueryReply';
import type { BigQueryTable } from '../model/BigQueryTable';
import { readQueryPages } from '../query/readQueryPages';
import { listBigQueryItems } from '../schema/listBigQueryItems';
import { readBigQuerySchema } from '../schema/readBigQuerySchema';
import { toResultRows } from '../values/toResultRows';
import { VIEW_TYPES } from '../constants/viewTypes';

interface RunningJob {
  readonly id: string;
  readonly location?: string;
  readonly controller: AbortController;
}


// BigQuery through its REST API. The project is the database and its datasets are the namespaces; every statement
// is a job, which cancelling stops on the server. There is no session, so nothing can make it read-only there.
export class BigQueryAdapter implements DatabaseAdapter {
  private readonly client: BigQueryClient;
  private readonly kind: DriverId;
  private running?: RunningJob;

  constructor(target: ConnectionTarget) {
    this.kind = target.kind;
    this.client = new BigQueryClient(toBigQueryEndpoint(target));
  }

  async connect(): Promise<void> {
    await this.client.request('GET', '/datasets?maxResults=1');
  }

  async dispose(): Promise<void> {
    this.running?.controller.abort();
  }

  onDisconnect(): void {
    // Each request opens its own connection, so there is no session to lose.
  }

  async listDatabases(): Promise<string[]> {
    return [this.client.project];
  }

  async listNamespaces(): Promise<string[]> {
    const datasets = await listBigQueryItems<{ datasetReference: { datasetId: string } }>(this.client, '/datasets', 'datasets');
    return datasets.map((dataset) => dataset.datasetReference.datasetId).sort();
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    const tables = await listBigQueryItems<BigQueryTable>(this.client, `/datasets/${encodeURIComponent(namespace)}/tables`, 'tables');
    return tables.map((table) => ({ namespace, name: table.tableReference.tableId, kind: VIEW_TYPES.has(table.type ?? '') ? 'view' : 'table' }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readBigQuerySchema(this.client, this.kind, namespace);
  }

  async runQuery(sql: string, maxRows: number): Promise<QueryResult> {
    return this.read(sql, [], maxRows);
  }

  // A dry run checks the statement and tells how many bytes it would read, which is what a query costs.
  async explain(sql: string): Promise<QueryResult> {
    const startedAt = Date.now();
    const reply = await this.client.request<BigQueryQueryReply>('POST', '/queries', { query: sql, useLegacySql: false, dryRun: true }, { sql });
    const rows = [[l10n.t('Statement type'), reply.statementType ?? null], [l10n.t('Bytes it would read'), reply.totalBytesProcessed ?? null], [l10n.t('Served from the cache'), reply.cacheHit ?? null]];
    return { columns: [l10n.t('Item'), l10n.t('Value')], rows, truncated: false, durationMs: Date.now() - startedAt };
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.read(statement.sql, statement.params, Number.MAX_SAFE_INTEGER);
  }

  // DML runs statement by statement: a script of several statements would be a transaction of its own, but its
  // count of changed rows would no longer say which statement found nothing.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    let total = 0;
    for (const statement of statements) {
      const result = await this.read(statement.sql, statement.params, 0);
      assertExpectedRows(statement, result.affectedRows ?? 0);
      total += result.affectedRows ?? 0;
    }
    return total;
  }

  async cancelRunningQuery(): Promise<void> {
    const job = this.running;
    if (!job) {
      return;
    }
    job.controller.abort();
    const location = job.location ? `?location=${encodeURIComponent(job.location)}` : '';
    await this.client.request('POST', `/jobs/${encodeURIComponent(job.id)}/cancel${location}`);
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    for await (const reply of readQueryPages(this.client, statement.sql, statement.params, { pageSize: batchSize })) {
      const { columns, rows } = toResultRows(reply);
      yield { columns, rows };
    }
  }

  async enforceReadOnly(): Promise<void> {
    // There is no read-only session; the statements of a read-only connection are checked before they run.
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SELECT * FROM ${quoteTable(this.kind, table)} LIMIT ${limit};`;
  }

  // Reads page after page until the limit; a cancelled job rejects with the abort of its request.
  private async read(sql: string, params: readonly CellValue[], maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const controller = new AbortController();
    const onJob = (id: string, location?: string): void => {
      this.running = { id, location, controller };
    };
    const rows: unknown[][] = [];
    let last: BigQueryQueryReply = {};
    try {
      for await (const reply of readQueryPages(this.client, sql, params, { pageSize: maxRows + 1, signal: controller.signal, onJob })) {
        last = reply;
        rows.push(...toResultRows(reply).rows);
        if (rows.length > maxRows) {
          break;
        }
      }
    } catch (error) {
      throw controller.signal.aborted ? new Error(l10n.t('The query was canceled.')) : error;
    } finally {
      this.running = this.running?.controller === controller ? undefined : this.running;
    }
    const { columns, columnTypes } = toResultRows(last);
    return { columns, columnTypes, rows: rows.slice(0, maxRows), affectedRows: last.numDmlAffectedRows === undefined ? undefined : Number(last.numDmlAffectedRows), truncated: rows.length > maxRows, durationMs: Date.now() - startedAt };
  }
}
