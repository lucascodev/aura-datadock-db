/** Runs a catalog query with named binds and returns each row as an object keyed by column name. */
export type OracleRecordReader = (sql: string, binds: Readonly<Record<string, string>>) => Promise<Record<string, unknown>[]>;
