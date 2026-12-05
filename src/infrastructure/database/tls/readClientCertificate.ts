import { readFileSync } from 'node:fs';
import type { ConnectionTls } from '../../../domain/connection/model/ConnectionTls';

interface ClientCertificate {
  readonly cert?: string;
  readonly key?: string;
}

export function readClientCertificate(tls: ConnectionTls): ClientCertificate {
  if (!tls.certFile || !tls.keyFile) {
    return {};
  }
  return { cert: readFileSync(tls.certFile, 'utf8'), key: readFileSync(tls.keyFile, 'utf8') };
}
