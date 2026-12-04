import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

const DEFAULT_COCKROACH_USER = 'root';
const DEFAULT_COCKROACH_DATABASE = 'defaultdb';

export function resolveCockroachCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  return {
    user: env.COCKROACH_USER || DEFAULT_COCKROACH_USER,
    password: env.COCKROACH_PASSWORD || undefined,
    database: env.COCKROACH_DATABASE || DEFAULT_COCKROACH_DATABASE,
  };
}
