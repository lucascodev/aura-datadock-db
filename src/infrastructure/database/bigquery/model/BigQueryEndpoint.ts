import type { HttpTls } from '../../http/model/HttpTls';

/** Where the API answers, the project queries run in, and how each request is signed, when the server checks it. */
export interface BigQueryEndpoint {
  readonly baseUrl: string;
  readonly project: string;
  readonly tls: HttpTls;
  readonly authorize?: () => Promise<string>;
}
