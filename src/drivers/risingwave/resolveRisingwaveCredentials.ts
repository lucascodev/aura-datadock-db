import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

// The image starts without a password, as the default user on the default database.
export function resolveRisingwaveCredentials(): ResolvedCredentials {
  return { user: 'root', password: '', database: 'dev' };
}
