import type { RequestOptions } from 'node:https';

/** The TLS options of a request to a database that answers over HTTPS. */
export type HttpTls = Pick<RequestOptions, 'ca' | 'cert' | 'key' | 'rejectUnauthorized' | 'servername'>;
