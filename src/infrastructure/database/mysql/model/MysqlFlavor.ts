export interface MysqlFlavor {
  /** Makes the session reject writes, or undefined when the server has no such mode. */
  readonly readOnlySessionSql: string | undefined;
  /** Reads the version of the server in a column named version, when VERSION() reports the protocol's instead. */
  readonly serverVersionSql?: string;
}
