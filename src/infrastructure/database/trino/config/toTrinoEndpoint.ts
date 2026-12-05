import { readFileSync } from 'node:fs';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { readClientCertificate } from '../../tls/readClientCertificate';
import type { TrinoEndpoint } from '../model/TrinoEndpoint';

// Trino requires a user on every request, even when it checks no password.
const DEFAULT_USER = 'aura-datadock';

function toTls(target: ConnectionTarget): TrinoEndpoint['tls'] {
  const { tls } = target;
  if (tls.mode === 'off') {
    return {};
  }
  return {
    rejectUnauthorized: tls.mode === 'verified',
    ca: tls.mode === 'verified' && tls.caFile ? readFileSync(tls.caFile, 'utf8') : undefined,
    servername: tls.serverName,
    ...readClientCertificate(tls),
  };
}

// Without TLS the coordinator speaks plain HTTP; with it, HTTPS. A password goes as HTTP basic authentication,
// which Trino accepts only over HTTPS.
export function toTrinoEndpoint(target: ConnectionTarget): TrinoEndpoint {
  const scheme = target.tls.mode === 'off' ? 'http' : 'https';
  const host = target.host?.includes(':') ? `[${target.host}]` : target.host;
  const user = target.user || DEFAULT_USER;
  return {
    baseUrl: `${scheme}://${host}:${target.port}`,
    user,
    authorization: target.password ? `Basic ${Buffer.from(`${user}:${target.password}`).toString('base64')}` : undefined,
    tls: toTls(target),
  };
}
