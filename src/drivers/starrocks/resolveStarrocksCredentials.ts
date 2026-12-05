import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

// The all-in-one image starts with root and no password, and no database of its own.
export function resolveStarrocksCredentials(): ResolvedCredentials {
  return { user: 'root', password: '' };
}
