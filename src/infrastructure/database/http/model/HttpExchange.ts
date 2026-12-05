import type { HttpTls } from './HttpTls';

/** A request to a database or service reached over HTTP. */
export interface HttpRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: string;
  readonly tls: HttpTls;
  readonly signal?: AbortSignal;
}

/** Its reply: JSON parsed with large whole numbers kept as text, or the text itself when it is not JSON. */
export interface HttpReply {
  readonly status: number;
  readonly body: unknown;
}
