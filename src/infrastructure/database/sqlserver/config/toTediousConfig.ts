import { readFileSync } from 'node:fs';
import { DEFAULT_HOST } from '../../constants/defaultHost';
import type { ConnectionConfiguration } from 'tedious';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { ConnectionTls } from '../../../../domain/connection/model/ConnectionTls';
import { CONNECT_TIMEOUT_MS } from '../../constants/connectTimeout';
import { APPLICATION_NAME } from '../../constants/applicationName';
import { splitSqlServerName } from './splitSqlServerName';

// Long reads are stopped by the user, not by a timer.
const NO_REQUEST_TIMEOUT = 0;

export function toTediousConfig(target: ConnectionTarget): ConnectionConfiguration {
  // "host\INSTANCE" asks the SQL Browser service for the port, so the port of the form is left out.
  const { prefix: server, name: instanceName } = splitSqlServerName(target.host ?? DEFAULT_HOST);
  return {
    server: server ?? instanceName,
    authentication: toTediousAuthentication(target.user, target.password ?? ''),
    options: {
      ...(server ? { instanceName } : { port: target.port }),
      database: target.database,
      appName: APPLICATION_NAME,
      connectTimeout: CONNECT_TIMEOUT_MS,
      requestTimeout: NO_REQUEST_TIMEOUT,
      useUTC: true,
      ...toTediousTls(target.tls),
    },
  };
}

// "DOMAIN\user" signs in with Windows (NTLM); any other user name is a SQL Server login.
function toTediousAuthentication(user: string, password: string): ConnectionConfiguration['authentication'] {
  const { prefix: domain, name: userName } = splitSqlServerName(user);
  return domain
    ? { type: 'ntlm', options: { domain, userName, password } }
    : { type: 'default', options: { userName, password } };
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
