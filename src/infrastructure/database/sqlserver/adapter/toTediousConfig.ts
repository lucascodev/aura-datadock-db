import { readFileSync } from 'node:fs';
import type { ConnectionConfiguration } from 'tedious';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { ConnectionTls } from '../../../../domain/connection/model/ConnectionTls';
import { CONNECT_TIMEOUT_MS } from '../../constants/connectTimeout';
import { APPLICATION_NAME } from '../../constants/applicationName';

const DEFAULT_HOST = 'localhost';
// Long reads are stopped by the user, not by a timer.
const NO_REQUEST_TIMEOUT = 0;

export function toTediousConfig(target: ConnectionTarget): ConnectionConfiguration {
  return {
    server: target.host ?? DEFAULT_HOST,
    authentication: { type: 'default', options: { userName: target.user, password: target.password ?? '' } },
    options: {
      port: target.port,
      database: target.database,
      appName: APPLICATION_NAME,
      connectTimeout: CONNECT_TIMEOUT_MS,
      requestTimeout: NO_REQUEST_TIMEOUT,
      useUTC: true,
      ...toTediousTls(target.tls),
    },
  };
}

function toTediousTls(tls: ConnectionTls): NonNullable<ConnectionConfiguration['options']> {
  switch (tls.mode) {
    case 'off':
      return { encrypt: false, trustServerCertificate: true };
    case 'required':
      return { encrypt: true, trustServerCertificate: true };
    case 'verified':
      return {
        encrypt: true,
        trustServerCertificate: false,
        serverName: tls.serverName,
        cryptoCredentialsDetails: tls.caFile ? { ca: readFileSync(tls.caFile, 'utf8') } : {},
      };
  }
}
