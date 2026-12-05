import { sendHttpRequest } from '../../http/client/sendHttpRequest';
import type { BigQueryEndpoint } from '../model/BigQueryEndpoint';
import { toBigQueryError } from './toBigQueryError';
import { HTTP_BAD_REQUEST } from '../../constants/httpBadRequest';


// The REST API keeps no connection: every request carries a fresh token, and a reply of 400 or more is an error,
// pointed at its place in the statement when it names one.
export class BigQueryClient {
  constructor(private readonly endpoint: BigQueryEndpoint) {}

  get project(): string {
    return this.endpoint.project;
  }

  async request<T>(method: 'GET' | 'POST', path: string, body?: unknown, options: { readonly signal?: AbortSignal; readonly sql?: string } = {}): Promise<T> {
    const authorization = this.endpoint.authorize ? await this.endpoint.authorize() : undefined;
    const reply = await sendHttpRequest({
      method,
      url: `${this.endpoint.baseUrl}/projects/${encodeURIComponent(this.endpoint.project)}${path}`,
      headers: { accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(authorization ? { authorization } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      tls: this.endpoint.tls,
      signal: options.signal,
    });
    if (reply.status >= HTTP_BAD_REQUEST) {
      throw toBigQueryError(reply.status, reply.body, options.sql);
    }
    return reply.body as T;
  }
}
