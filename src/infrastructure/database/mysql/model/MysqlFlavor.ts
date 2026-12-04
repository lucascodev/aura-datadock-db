export interface MysqlFlavor {
  /** Makes the session reject writes, or undefined when the server has no such mode. */
  readonly readOnlySessionSql: string | undefined;
}
