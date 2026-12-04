import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

// The TiDB image reads no credentials from the environment: it always starts with root and no password.
const TIDB_USER = 'root';

export function resolveTidbCredentials(): ResolvedCredentials {
  return { user: TIDB_USER };
}
