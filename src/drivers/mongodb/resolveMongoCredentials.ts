import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

const BITNAMI_DEFAULT_ROOT_USER = 'root';

// The official image creates a root user from MONGO_INITDB_ROOT_*; the Bitnami image from MONGODB_ROOT_*.
// Without those, the server runs without authentication.
export function resolveMongoCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  const database = env.MONGO_INITDB_DATABASE || env.MONGODB_DATABASE || undefined;
  if (env.MONGO_INITDB_ROOT_USERNAME) {
    return { user: env.MONGO_INITDB_ROOT_USERNAME, password: env.MONGO_INITDB_ROOT_PASSWORD, database };
  }
  if (env.MONGODB_ROOT_PASSWORD) {
    return { user: env.MONGODB_ROOT_USER || BITNAMI_DEFAULT_ROOT_USER, password: env.MONGODB_ROOT_PASSWORD, database };
  }
  return { user: '', database };
}
