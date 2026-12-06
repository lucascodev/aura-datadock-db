/** What every statement runs in, since each request of the SQL API opens a session of its own. */
export interface SnowflakeContext {
  readonly database?: string;
  readonly schema?: string;
  readonly warehouse?: string;
  readonly role?: string;
}
