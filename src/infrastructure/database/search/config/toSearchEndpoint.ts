import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { toHttpBaseUrl } from '../../http/client/toHttpBaseUrl';
import { toHttpTls } from '../../http/client/toHttpTls';
import type { SearchEndpoint } from '../model/SearchEndpoint';

// A user and password go as HTTP basic authentication; a server without security takes requests with neither.
export function toSearchEndpoint(target: ConnectionTarget): SearchEndpoint {
  const hasCredentials = Boolean(target.user || target.password);
  return {
    baseUrl: toHttpBaseUrl(target),
    authorization: hasCredentials ? `Basic ${Buffer.from(`${target.user}:${target.password ?? ''}`).toString('base64')}` : undefined,
    tls: toHttpTls(target),
  };
}
