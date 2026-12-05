import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

// The clickhouse-server image creates the user, password and database of these variables, or uses "default".
export function resolveClickHouseCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  return {
    user: env.CLICKHOUSE_USER || 'default',
    password: env.CLICKHOUSE_PASSWORD,
    database: env.CLICKHOUSE_DB,
  };
}
