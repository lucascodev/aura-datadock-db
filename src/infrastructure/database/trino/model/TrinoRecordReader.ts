/** Runs a catalog query and returns each row as an object keyed by column name. */
export type TrinoRecordReader = (sql: string) => Promise<Record<string, unknown>[]>;
