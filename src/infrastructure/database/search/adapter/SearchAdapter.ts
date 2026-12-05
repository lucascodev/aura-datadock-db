import { searchPath } from '../../../../application/editing/search/searchPath';
import { toSearchStatement } from '../../../../application/editing/search/toSearchStatement';
import { parseConsoleRequest } from '../../../../application/query/console/parsing/parseConsoleRequest';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import { assertExpectedRows } from '../../../../domain/database/rules/assertExpectedRows';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { SearchClient } from '../client/SearchClient';
import { toSearchEndpoint } from '../config/toSearchEndpoint';
import { SearchQueryError } from '../errors/SearchQueryError';
import type { SearchFlavor } from '../model/SearchFlavor';
import type { SearchRows } from '../model/SearchRows';
import { toSearchRows } from '../results/toSearchRows';
import { readSearchSchema } from '../schema/readSearchSchema';
import { countChangedDocuments } from './countChangedDocuments';
import { explainSearchRequest } from './explainSearchRequest';
import { readRequestedFields } from './readRequestedFields';
import { readSqlPages } from './readSqlPages';
import { scrollSearch } from './scrollSearch';

interface ServerInfo {
  readonly cluster_name: string;
  readonly version?: { readonly number?: string };
}

// A document that is gone, or an _id that already exists, means the row is not as it was read.
const ROW_NOT_AS_READ = new Set([404, 409]);

// Elasticsearch and OpenSearch through their REST API. The cluster is the database and its only namespace, indexes
// are the tables, and every query is a request of the Dev Tools console. There are no transactions: a save sends its
// requests one by one and stops at the first document that is not as it was read.
export class SearchAdapter implements DatabaseAdapter {
  private readonly client: SearchClient;
  private readonly kind: DriverId;
  private info?: ServerInfo;
  private running?: AbortController;

  constructor(
    target: ConnectionTarget,
    private readonly flavor: SearchFlavor,
  ) {
    this.kind = target.kind;
    this.client = new SearchClient(toSearchEndpoint(target));
  }

  async connect(): Promise<void> {
    this.info = (await this.client.readJson('GET', '/')) as ServerInfo;
  }

  async dispose(): Promise<void> {
    this.running?.abort();
  }

  onDisconnect(): void {
    // Each request opens its own connection, so there is no session to lose.
  }

  async listDatabases(): Promise<string[]> {
    return [this.server.cluster_name];
  }

  async listNamespaces(): Promise<string[]> {
    return [this.server.cluster_name];
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    return (await this.readSchema(namespace)).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  readSchema(namespace: string): Promise<NamespaceSchema> {
    return readSearchSchema(this.client, this.kind, namespace);
  }

  runQuery(text: string, maxRows: number): Promise<QueryResult> {
    return this.track((signal) => this.execute(parseConsoleRequest(text), maxRows, signal));
  }

  explain(text: string): Promise<QueryResult> {
    return this.track(async (signal) => ({ ...(await explainSearchRequest(this.client, this.flavor, parseConsoleRequest(text), signal)), truncated: false }));
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.track((signal) => this.execute(parseConsoleRequest(statement.sql), Number.MAX_SAFE_INTEGER, signal));
  }

  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    let total = 0;
    for (const statement of statements) {
      const response = await this.client.send(parseConsoleRequest(statement.sql));
      const isRowNotAsRead = statement.expectedRows !== undefined && ROW_NOT_AS_READ.has(response.status);
      if (!isRowNotAsRead) {
        this.client.assertSucceeded(response);
      }
      const changed = isRowNotAsRead ? 0 : (countChangedDocuments(response.body) ?? 0);
      assertExpectedRows(statement, changed);
      total += changed;
    }
    return total;
  }

  async cancelRunningQuery(): Promise<void> {
    this.running?.abort();
  }

  streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    return scrollSearch(this.client, parseConsoleRequest(statement.sql), batchSize);
  }

  async enforceReadOnly(): Promise<void> {
    // The REST API has no read-only session; the requests of a read-only connection are checked before they run.
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return toSearchStatement('GET', searchPath(table.name, '_search'), { size: limit }).sql;
  }

  async readServerVersion(): Promise<string | undefined> {
    return this.server.version?.number;
  }

  private get server(): ServerInfo {
    if (!this.info) {
      throw new Error(l10n.t('Not connected to {0}.', this.flavor.label));
    }
    return this.info;
  }

  private async execute(request: SearchRequest, maxRows: number, signal: AbortSignal): Promise<Omit<QueryResult, 'durationMs'>> {
    if (request.path.split('?')[0] === this.flavor.sqlPath) {
      return readSqlPages(this.client, this.flavor, request, maxRows, signal);
    }
    const response = await this.client.send(request, signal);
    // HEAD answers whether something exists, so its 404 is an answer and not an error.
    if (request.method !== 'HEAD') {
      this.client.assertSucceeded(response);
    }
    const rows: SearchRows = toSearchRows(response, readRequestedFields(request));
    return { ...rows, rows: rows.rows.slice(0, maxRows), truncated: rows.rows.length > maxRows, affectedRows: countChangedDocuments(response.body) };
  }

  // A cancelled request rejects with the abort of its connection, reported as a cancelled query.
  private async track(run: (signal: AbortSignal) => Promise<Omit<QueryResult, 'durationMs'>>): Promise<QueryResult> {
    const controller = new AbortController();
    this.running = controller;
    const startedAt = Date.now();
    try {
      return { ...(await run(controller.signal)), durationMs: Date.now() - startedAt };
    } catch (error) {
      throw controller.signal.aborted && !(error instanceof SearchQueryError) ? new Error(l10n.t('The query was canceled.')) : error;
    } finally {
      this.running = this.running === controller ? undefined : this.running;
    }
  }
}
