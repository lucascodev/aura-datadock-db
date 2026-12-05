import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

const REQUIREPASS = '--requirepass';

// The official image takes its password in the command, as redis-server --requirepass; images such as Bitnami's
// take it from REDIS_PASSWORD or VALKEY_PASSWORD. Without one, the server accepts every client.
export function resolveRedisCredentials(env: Readonly<Record<string, string>>, command: readonly string[]): ResolvedCredentials {
  const index = command.indexOf(REQUIREPASS);
  const password = index === -1 ? (env.REDIS_PASSWORD ?? env.VALKEY_PASSWORD) : command[index + 1];
  return { user: '', password: password || undefined };
}
