import { readFileSync } from 'node:fs';
import type { ClientOptions } from 'hdb';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { readClientCertificate } from '../../tls/readClientCertificate';

// hdb turns TLS on when a key such as ca is present at all, so only the options that have a value are passed.
function definedOnly<T extends object>(options: T): Partial<T> {
  return Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined)) as Partial<T>;
}

// Required TLS encrypts without checking the certificate; Verified checks it, against the CA file when one is set.
// The database field names a tenant database, found through the system database the port belongs to.
export function toHanaClientOptions(target: ConnectionTarget): ClientOptions {
  const { tls } = target;
  const encryption = tls.mode === 'off' ? {} : definedOnly({
    useTLS: true,
    rejectUnauthorized: tls.mode === 'verified',
    ca: tls.mode === 'verified' && tls.caFile ? readFileSync(tls.caFile, 'utf8') : undefined,
    servername: tls.serverName,
    ...readClientCertificate(tls),
  });
  return { host: target.host ?? '', port: target.port ?? 0, user: target.user, password: target.password ?? '', ...definedOnly({ databaseName: target.database || undefined }), ...encryption };
}
