import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { toHttpBaseUrl } from '../../http/client/toHttpBaseUrl';
import { toHttpTls } from '../../http/client/toHttpTls';
import { SnowflakeTokenSource } from '../auth/SnowflakeTokenSource';
import { toSnowflakeCredentials } from '../auth/toSnowflakeCredentials';
import type { SnowflakeEndpoint } from '../model/SnowflakeEndpoint';
import { toSnowflakeName } from '../query/toSnowflakeName';

function toOptionalName(written: string | undefined): string | undefined {
  return written?.trim() ? toSnowflakeName(written) : undefined;
}

// The database of the connection, and its warehouse and role when set; the defaults of the user fill the rest.
export function toSnowflakeEndpoint(target: ConnectionTarget): SnowflakeEndpoint {
  const tokens = new SnowflakeTokenSource(toSnowflakeCredentials(target));
  return {
    baseUrl: toHttpBaseUrl(target),
    tls: toHttpTls(target),
    context: {
      database: toOptionalName(target.database),
      warehouse: toOptionalName(target.options?.warehouse),
      role: toOptionalName(target.options?.role),
    },
    authorize: () => tokens.authorize(),
  };
}
