import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';
import { isTruthyFlag } from '../standard/isTruthyFlag';

const DEFAULT_USER = 'postgres';
// The Bitnami image names its variables POSTGRESQL_* and creates the postgres database when none is given.
const BITNAMI_PREFIX = 'POSTGRESQL_';
const BITNAMI_DEFAULT_DATABASE = 'postgres';

export function resolvePostgresCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  const isBitnami = Object.keys(env).some((name) => name.startsWith(BITNAMI_PREFIX));
  const user = env.POSTGRES_USER || env.POSTGRESQL_USERNAME || DEFAULT_USER;
  const allowsEmptyPassword = env.POSTGRES_HOST_AUTH_METHOD === 'trust' || isTruthyFlag(env.ALLOW_EMPTY_PASSWORD);
  const adminPassword = user === DEFAULT_USER ? env.POSTGRESQL_POSTGRES_PASSWORD : undefined;
  return {
    user,
    password: env.POSTGRES_PASSWORD ?? env.POSTGRESQL_PASSWORD ?? adminPassword ?? (allowsEmptyPassword ? '' : undefined),
    database: env.POSTGRES_DB || env.POSTGRESQL_DATABASE || (isBitnami ? BITNAMI_DEFAULT_DATABASE : user),
  };
}
