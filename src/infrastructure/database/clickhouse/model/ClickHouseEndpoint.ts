import type { RequestOptions } from 'node:https';

/** Where the HTTP interface answers, who signs in and the database queries run in by default. */
export interface ClickHouseEndpoint {
  readonly baseUrl: string;
  readonly user: string;
  readonly password?: string;
  readonly database: string;
  readonly tls: Pick<RequestOptions, 'ca' | 'cert' | 'key' | 'rejectUnauthorized' | 'servername'>;
}
