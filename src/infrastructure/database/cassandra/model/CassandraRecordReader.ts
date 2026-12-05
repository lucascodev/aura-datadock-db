/** Runs a catalog query with its parameters and returns each row as an object keyed by column name. */
export type CassandraRecordReader = (cql: string, params: readonly string[]) => Promise<Record<string, unknown>[]>;
