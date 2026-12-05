import { setTimeout as delay } from 'node:timers/promises';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { TrinoQueryError } from '../errors/TrinoQueryError';
import type { TrinoEndpoint } from '../model/TrinoEndpoint';
import type { TrinoHttpRequest, TrinoHttpResponse } from '../model/TrinoHttp';
import type { TrinoOutcome, TrinoPage } from '../model/TrinoOutcome';
import type { TrinoQueryResults } from '../model/TrinoQueryResults';
import { requestTrinoJson } from './requestTrinoJson';
import { locateTrinoError } from './locateTrinoError';
import { HTTP_OK } from '../../constants/httpOk';

const CLIENT_SOURCE = 'aura-datadock';
const HTTP_UNAUTHORIZED = 401;
// The coordinator answers these while it is busy; the request is simply sent again.
const RETRIED_STATUSES = new Set([429, 502, 503, 504]);
const MAX_RETRIES = 10;
const RETRY_STEP_MS = 50;
const MAX_ERROR_TEXT = 300;

// Trino has no connection: each query is a POST that returns its first results and a nextUri to follow until the
// query ends. Cancelling deletes the nextUri of the running query. A USE statement changes the session, which the
// coordinator reports in headers and the client keeps for the next queries.
export class TrinoClient {
  private runningUri?: string;

  constructor(
    private readonly endpoint: TrinoEndpoint,
    private catalog?: string,
    private schema?: string,
  ) {}

  async execute(sql: string, maxRows: number): Promise<TrinoOutcome> {
    let page: TrinoPage = { columns: [], columnTypes: [], rows: [] };
    const rows: unknown[][] = [];
    for await (const results of this.follow(sql)) {
      page = { ...this.toPage(results, page), rows };
      rows.push(...(results.data ?? []).map((row) => [...row]));
      if (rows.length > maxRows) {
        rows.length = maxRows;
        return { ...page, truncated: true };
      }
    }
    return { ...page, truncated: false };
  }

  // A query without rows still gives one batch, so an export writes the header of its columns.
  async *batches(sql: string): AsyncGenerator<TrinoPage> {
    let page: TrinoPage = { columns: [], columnTypes: [], rows: [] };
    let hasRows = false;
    for await (const results of this.follow(sql)) {
      page = this.toPage(results, page);
      if (page.rows.length > 0) {
        hasRows = true;
        yield page;
      }
    }
    if (!hasRows) {
      yield page;
    }
  }

  async cancel(): Promise<void> {
    const uri = this.runningUri;
    this.runningUri = undefined;
    if (uri) {
      await this.send({ method: 'DELETE', url: uri, headers: this.headers() });
    }
  }

  // Leaving the loop early, as when the row limit is reached, cancels the rest of the query on the server.
  private async *follow(sql: string): AsyncGenerator<TrinoQueryResults> {
    let results = await this.read({ method: 'POST', url: `${this.endpoint.baseUrl}/v1/statement`, headers: this.headers(), body: sql }, sql);
    try {
      yield results;
      while (results.nextUri) {
        this.runningUri = results.nextUri;
        results = await this.read({ method: 'GET', url: results.nextUri, headers: this.headers() }, sql);
        yield results;
      }
    } finally {
      if (results.nextUri) {
        await this.send({ method: 'DELETE', url: results.nextUri, headers: this.headers() }).catch(() => undefined);
      }
      this.runningUri = undefined;
    }
  }

  private toPage(results: TrinoQueryResults, previous: TrinoPage): TrinoPage {
    const columns = results.columns ?? [];
    return {
      columns: columns.length > 0 ? columns.map((column) => column.name) : previous.columns,
      columnTypes: columns.length > 0 ? columns.map((column) => column.type) : previous.columnTypes,
      rows: results.data ?? [],
      updateCount: results.updateCount ?? previous.updateCount,
    };
  }

  private async read(request: TrinoHttpRequest, sql: string): Promise<TrinoQueryResults> {
    const response = await this.send(request);
    this.keepSession(response);
    if (response.status === HTTP_UNAUTHORIZED) {
      throw new Error(l10n.t('Trino refused the user or the password.'));
    }
    const results = response.body as TrinoQueryResults | string | undefined;
    if (response.status !== HTTP_OK || typeof results !== 'object') {
      throw new Error(l10n.t('Trino answered with HTTP {0}: {1}', response.status, String(results ?? '').slice(0, MAX_ERROR_TEXT)));
    }
    if (results.error) {
      throw new TrinoQueryError(results.error, locateTrinoError(sql, results.error));
    }
    return results;
  }

  private async send(request: TrinoHttpRequest): Promise<TrinoHttpResponse> {
    for (let attempt = 1; ; attempt++) {
      const response = await requestTrinoJson(this.endpoint, request);
      if (!RETRIED_STATUSES.has(response.status) || attempt === MAX_RETRIES) {
        return response;
      }
      await delay(RETRY_STEP_MS * attempt);
    }
  }

  private keepSession(response: TrinoHttpResponse): void {
    const catalog = response.headers['x-trino-set-catalog'];
    const schema = response.headers['x-trino-set-schema'];
    this.catalog = typeof catalog === 'string' ? catalog : this.catalog;
    this.schema = typeof schema === 'string' ? schema : this.schema;
  }

  private headers(): Record<string, string> {
    const { user, authorization } = this.endpoint;
    return {
      'X-Trino-User': user,
      'X-Trino-Source': CLIENT_SOURCE,
      'Content-Type': 'text/plain; charset=utf-8',
      ...(this.catalog ? { 'X-Trino-Catalog': this.catalog } : {}),
      ...(this.schema ? { 'X-Trino-Schema': this.schema } : {}),
      ...(authorization ? { Authorization: authorization } : {}),
    };
  }
}
