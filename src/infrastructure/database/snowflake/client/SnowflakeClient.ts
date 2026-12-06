import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { HTTP_BAD_REQUEST } from '../../constants/httpBadRequest';
import { sendHttpRequest } from '../../http/client/sendHttpRequest';
import type { SnowflakeBinding } from '../model/SnowflakeBinding';
import type { SnowflakeContext } from '../model/SnowflakeContext';
import type { SnowflakeEndpoint } from '../model/SnowflakeEndpoint';
import type { SnowflakeReply } from '../model/SnowflakeReply';
import { toSnowflakeError } from './toSnowflakeError';

const STATEMENTS_PATH = '/api/v2/statements';
// The API answers 202 while a statement is still running, after waiting about 45 seconds for it.
const HTTP_ACCEPTED = 202;
const POLL_INTERVAL_MS = 500;
const USER_AGENT = 'AuraDataDockDb';

interface ExecuteOptions {
  readonly signal?: AbortSignal;
  /** Told the handle of the statement as soon as the API gives it, so it can be cancelled. */
  readonly onHandle?: (handle: string) => void;
}

// The SQL API keeps no session: each statement carries the context it runs in and a signed token, and a statement
// that takes long is asked for again until it ends.
export class SnowflakeClient {
  private current: SnowflakeContext;

  constructor(private readonly endpoint: SnowflakeEndpoint) {
    this.current = endpoint.context;
  }

  get context(): SnowflakeContext {
    return this.current;
  }

  useContext(change: SnowflakeContext): void {
    this.current = { ...this.current, ...change };
  }

  async execute(statement: string, bindings: Readonly<Record<string, SnowflakeBinding>> | undefined, options: ExecuteOptions = {}): Promise<SnowflakeReply> {
    const body = { statement, ...this.current, bindings, parameters: { MULTI_STATEMENT_COUNT: '1' } };
    let { status, reply } = await this.request('POST', `${STATEMENTS_PATH}?requestId=${randomUUID()}`, body, statement, options.signal);
    if (reply.statementHandle) {
      options.onHandle?.(reply.statementHandle);
    }
    while (status === HTTP_ACCEPTED) {
      await delay(POLL_INTERVAL_MS, undefined, { signal: options.signal });
      ({ status, reply } = await this.request('GET', `${STATEMENTS_PATH}/${encodeURIComponent(reply.statementHandle ?? '')}`, undefined, statement, options.signal));
    }
    return reply;
  }

  async fetchPartition(handle: string, partition: number, signal?: AbortSignal): Promise<SnowflakeReply> {
    return (await this.request('GET', `${STATEMENTS_PATH}/${encodeURIComponent(handle)}?partition=${partition}`, undefined, undefined, signal)).reply;
  }

  async cancel(handle: string): Promise<void> {
    await this.request('POST', `${STATEMENTS_PATH}/${encodeURIComponent(handle)}/cancel`);
  }

  private async request(method: 'GET' | 'POST', path: string, body?: unknown, sql?: string, signal?: AbortSignal): Promise<{ status: number; reply: SnowflakeReply }> {
    const { token, tokenType } = this.endpoint.authorize();
    const response = await sendHttpRequest({
      method,
      url: `${this.endpoint.baseUrl}${path}`,
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${token}`,
        'x-snowflake-authorization-token-type': tokenType,
        'user-agent': USER_AGENT,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      tls: this.endpoint.tls,
      signal,
    });
    if (response.status >= HTTP_BAD_REQUEST) {
      throw toSnowflakeError(response.status, response.body, sql);
    }
    return { status: response.status, reply: response.body as SnowflakeReply };
  }
}
