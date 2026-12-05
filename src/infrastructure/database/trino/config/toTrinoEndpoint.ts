import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { toHttpBaseUrl } from '../../http/client/toHttpBaseUrl';
import { toHttpTls } from '../../http/client/toHttpTls';
import type { TrinoEndpoint } from '../model/TrinoEndpoint';

// Trino requires a user on every request, even when it checks no password.
const DEFAULT_USER = 'aura-datadock';

// Without TLS the coordinator speaks plain HTTP; with it, HTTPS. A password goes as HTTP basic authentication,
// which Trino accepts only over HTTPS.
export function toTrinoEndpoint(target: ConnectionTarget): TrinoEndpoint {
  const user = target.user || DEFAULT_USER;
  return {
    baseUrl: toHttpBaseUrl(target),
    user,
    authorization: target.password ? `Basic ${Buffer.from(`${user}:${target.password}`).toString('base64')}` : undefined,
    tls: toHttpTls(target),
  };
}
