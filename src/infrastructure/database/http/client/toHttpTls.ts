import { readFileSync } from 'node:fs';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { readClientCertificate } from '../../tls/readClientCertificate';
import type { HttpTls } from '../model/HttpTls';

// Required TLS encrypts without checking the certificate; Verified checks it, against the CA file when one is set.
export function toHttpTls(target: ConnectionTarget): HttpTls {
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
