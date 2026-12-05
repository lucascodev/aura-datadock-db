import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { toHttpBaseUrl } from '../../http/client/toHttpBaseUrl';
import { toHttpTls } from '../../http/client/toHttpTls';
import type { ClickHouseEndpoint } from '../model/ClickHouseEndpoint';

const DEFAULT_USER = 'default';
const DEFAULT_DATABASE = 'default';

// The HTTP interface answers on 8123, and over TLS on 8443, with the same requests.
export function toClickHouseEndpoint(target: ConnectionTarget): ClickHouseEndpoint {
  return {
    baseUrl: toHttpBaseUrl(target),
    user: target.user || DEFAULT_USER,
    password: target.password || undefined,
    database: target.database || DEFAULT_DATABASE,
    tls: toHttpTls(target),
  };
}
