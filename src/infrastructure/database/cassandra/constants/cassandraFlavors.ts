import type { CassandraFlavor } from '../model/CassandraFlavor';

export const CASSANDRA_FLAVOR: CassandraFlavor = { serverVersionSql: 'SELECT release_version FROM system.local', hiddenKeyspaces: [] };

// ScyllaDB reports the Cassandra version it speaks in system.local, and its own in system.versions.
export const SCYLLA_FLAVOR: CassandraFlavor = { serverVersionSql: 'SELECT version FROM system.versions', hiddenKeyspaces: ['audit'] };
