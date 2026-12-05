/** What differs between Cassandra and the databases that speak its protocol. */
export interface CassandraFlavor {
  readonly serverVersionSql: string;
  /** Keyspaces the server keeps for itself besides the system ones, like audit in ScyllaDB. */
  readonly hiddenKeyspaces: readonly string[];
}
