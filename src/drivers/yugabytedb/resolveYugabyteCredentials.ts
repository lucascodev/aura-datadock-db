import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

// yugabyted creates this user, with this password, when the container sets nothing else.
const DEFAULT_YUGABYTE_USER = 'yugabyte';
const DEFAULT_YUGABYTE_PASSWORD = 'yugabyte';

export function resolveYugabyteCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  const user = env.YSQL_USER || DEFAULT_YUGABYTE_USER;
  return {
    user,
    password: env.YSQL_PASSWORD || DEFAULT_YUGABYTE_PASSWORD,
    database: env.YSQL_DB || user,
  };
}
