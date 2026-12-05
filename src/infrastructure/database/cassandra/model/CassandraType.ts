/** A CQL type as the driver describes it: a code, and the types it holds for collections and tuples. */
export interface CassandraType {
  readonly code: number;
  readonly info?: unknown;
}
