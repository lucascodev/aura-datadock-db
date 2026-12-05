import { readFileSync } from 'node:fs';
import { auth, policies, type ClientOptions } from 'cassandra-driver';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { readClientCertificate } from '../../tls/readClientCertificate';

const CONNECT_TIMEOUT_MS = 10_000;

function toSslOptions(target: ConnectionTarget): ClientOptions['sslOptions'] {
  const { tls } = target;
  if (tls.mode === 'off') {
    return undefined;
  }
  return {
    rejectUnauthorized: tls.mode === 'verified',
    ca: tls.mode === 'verified' && tls.caFile ? readFileSync(tls.caFile, 'utf8') : undefined,
    servername: tls.serverName,
    ...readClientCertificate(tls),
  };
}

// Round robin needs no data center name, which a tool cannot know beforehand; a user only when the server asks.
export function toCassandraClientOptions(target: ConnectionTarget): ClientOptions {
  return {
    contactPoints: [`${target.host}:${target.port}`],
    policies: { loadBalancing: new policies.loadBalancing.RoundRobinPolicy() },
    authProvider: target.user ? new auth.PlainTextAuthProvider(target.user, target.password ?? '') : undefined,
    sslOptions: toSslOptions(target),
    socketOptions: { connectTimeout: CONNECT_TIMEOUT_MS },
    encoding: { useUndefinedAsUnset: true },
  };
}
