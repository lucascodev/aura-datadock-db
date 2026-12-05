import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { toHttpTls } from '../../http/client/toHttpTls';

const SOCKET_TIMEOUT_MS = 10_000;

// An empty user signs in as the default user, with the password of requirepass when there is one. The client does
// not reconnect by itself: a lost connection is reported, and the extension opens a new one when it is needed.
export function toRedisClientOptions(target: ConnectionTarget, database: number) {
  const tls = target.tls.mode === 'off' ? {} : { tls: true as const, ...toHttpTls(target) };
  return {
    socket: { host: target.host, port: target.port, connectTimeout: SOCKET_TIMEOUT_MS, reconnectStrategy: false as const, ...tls },
    username: target.user || undefined,
    password: target.password || undefined,
    database,
  };
}
