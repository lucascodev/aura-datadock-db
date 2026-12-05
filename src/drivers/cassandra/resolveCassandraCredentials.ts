import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

// The official image accepts every client; the Bitnami image creates the user of CASSANDRA_USER.
export function resolveCassandraCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  return { user: env.CASSANDRA_USER ?? '', password: env.CASSANDRA_PASSWORD };
}
