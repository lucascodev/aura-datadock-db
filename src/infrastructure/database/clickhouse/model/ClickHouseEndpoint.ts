import type { HttpTls } from '../../http/model/HttpTls';

/** Where the HTTP interface answers, who signs in and the database queries run in by default. */
export interface ClickHouseEndpoint {
  readonly baseUrl: string;
  readonly user: string;
  readonly password?: string;
  readonly database: string;
  readonly tls: HttpTls;
}
