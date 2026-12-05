import { readFileSync } from 'node:fs';
import type { ConnectionOptions as TlsConnectionOptions } from 'node:tls';
import type { ConnectionTls } from '../../../../domain/connection/model/ConnectionTls';
import { readClientCertificate } from '../../tls/readClientCertificate';

export function toPostgresSsl(tls: ConnectionTls): boolean | TlsConnectionOptions {
  switch (tls.mode) {
    case 'off':
      return false;
    case 'required':
      return { rejectUnauthorized: false, ...readClientCertificate(tls) };
    case 'verified':
      return {
        rejectUnauthorized: true,
        ca: tls.caFile ? readFileSync(tls.caFile, 'utf8') : undefined,
        servername: tls.serverName,
        ...readClientCertificate(tls),
      };
  }
}
