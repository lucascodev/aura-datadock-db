import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';
import type { BigQueryClient } from '../client/BigQueryClient';
import type { BigQueryQueryReply } from '../model/BigQueryQueryReply';
import { toQueryParameters } from './toQueryParameters';

// How long each request waits for the job on the server before answering that it is still running.
const WAIT_MS = 10_000;
const MAX_PAGE_SIZE = 10_000;

interface QueryOptions {
  readonly pageSize: number;
  readonly signal?: AbortSignal;
  /** Told the job as soon as it starts, so it can be cancelled. */
  readonly onJob?: (jobId: string, location?: string) => void;
}

function resultsPath(reply: BigQueryQueryReply, pageSize: number, pageToken?: string): string {
  const query = new URLSearchParams({ timeoutMs: String(WAIT_MS), maxResults: String(pageSize), 'formatOptions.useInt64Timestamp': 'true' });
  if (reply.jobReference?.location) {
    query.set('location', reply.jobReference.location);
  }
  if (pageToken) {
    query.set('pageToken', pageToken);
  }
  return `/queries/${encodeURIComponent(reply.jobReference?.jobId ?? '')}?${query}`;
}

// jobs.query answers with the first page when the job ends in time; otherwise the results are asked for until it
// ends, then page after page while there are more.
export async function* readQueryPages(client: BigQueryClient, sql: string, params: readonly CellValue[], options: QueryOptions): AsyncGenerator<BigQueryQueryReply> {
  const pageSize = Math.min(options.pageSize, MAX_PAGE_SIZE);
  const request = { signal: options.signal, sql };
  let reply = await client.request<BigQueryQueryReply>('POST', '/queries', {
    query: sql,
    useLegacySql: false,
    maxResults: pageSize,
    timeoutMs: WAIT_MS,
    formatOptions: { useInt64Timestamp: true },
    ...(params.length > 0 ? { parameterMode: 'POSITIONAL', queryParameters: toQueryParameters(params) } : {}),
  }, request);
  if (reply.jobReference) {
    options.onJob?.(reply.jobReference.jobId, reply.jobReference.location);
  }
  while (reply.jobComplete === false) {
    reply = { ...(await client.request<BigQueryQueryReply>('GET', resultsPath(reply, pageSize), undefined, request)), jobReference: reply.jobReference };
  }
  yield reply;
  while (reply.pageToken) {
    const next = await client.request<BigQueryQueryReply>('GET', resultsPath(reply, pageSize, reply.pageToken), undefined, request);
    reply = { ...next, schema: next.schema ?? reply.schema, jobReference: reply.jobReference };
    yield reply;
  }
}
