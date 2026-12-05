import { readFileSync } from 'node:fs';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { readClientCertificate } from '../../tls/readClientCertificate';
import type { ClickHouseEndpoint } from '../model/ClickHouseEndpoint';

const DEFAULT_USER = 'default';
const DEFAULT_DATABASE = 'default';

function toTls(target: ConnectionTarget): ClickHouseEndpoint['tls'] {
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

// The HTTP interface answers on 8123, and over TLS on 8443, with the same requests.
export function toClickHouseEndpoint(target: ConnectionTarget): ClickHouseEndpoint {
  const scheme = target.tls.mode === 'off' ? 'http' : 'https';
  const host = target.host?.includes(':') ? `[${target.host}]` : target.host;
  return {
    baseUrl: `${scheme}://${host}:${target.port}`,
    user: target.user || DEFAULT_USER,
    password: target.password || undefined,
    database: target.database || DEFAULT_DATABASE,
    tls: toTls(target),
  };
}
