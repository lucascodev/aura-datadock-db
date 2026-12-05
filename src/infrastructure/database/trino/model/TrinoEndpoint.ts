import type { HttpTls } from '../../http/model/HttpTls';

/** Where the coordinator answers and how each request reaches it, with the TLS options for https. */
export interface TrinoEndpoint {
  readonly baseUrl: string;
  readonly user: string;
  readonly authorization?: string;
  readonly tls: HttpTls;
}
