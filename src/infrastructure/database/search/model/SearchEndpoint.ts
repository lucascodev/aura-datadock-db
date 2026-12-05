import type { HttpTls } from '../../http/model/HttpTls';

/** Where the REST API answers, the Authorization header of each request and the TLS options for https. */
export interface SearchEndpoint {
  readonly baseUrl: string;
  readonly authorization?: string;
  readonly tls: HttpTls;
}
