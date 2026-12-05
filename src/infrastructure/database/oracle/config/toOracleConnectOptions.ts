import { readFileSync } from 'node:fs';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { OracleConnectOptions } from '../model/OracleModule';

// The pluggable database of Oracle AI Database Free, used when the connection names no service.
const DEFAULT_SERVICE = 'FREEPDB1';
const CONNECT_TIMEOUT_SECONDS = 15;

// Easy Connect: host:port/service, over TCPS when TLS is on. The CA file becomes the trust store of the thin driver,
// which also checks that the certificate names the host when TLS is verified.
export function toOracleConnectOptions(target: ConnectionTarget): OracleConnectOptions {
  const host = target.host?.includes(':') ? `[${target.host}]` : target.host;
  const protocol = target.tls.mode === 'off' ? '' : 'tcps://';
  const caFile = target.tls.mode === 'verified' ? target.tls.caFile : undefined;
  return {
    user: target.user,
    password: target.password,
    connectString: `${protocol}${host}:${target.port}/${target.database || DEFAULT_SERVICE}`,
    connectTimeout: CONNECT_TIMEOUT_SECONDS,
    sslServerDNMatch: target.tls.mode === 'verified',
    ...(caFile ? { walletContent: readFileSync(caFile, 'utf8') } : {}),
  };
}
