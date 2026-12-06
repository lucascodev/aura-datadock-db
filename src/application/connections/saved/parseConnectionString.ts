import type { TlsMode } from '../../../domain/connection/model/ConnectionTls';
import { findDriverByScheme } from '../../../drivers/catalog/findDriverByScheme';
import type { ParsedConnectionString } from '../model/ParsedConnectionString';
import { readConnectionStringOptions } from './readConnectionStringOptions';
import { readDriverConnectionString } from './readDriverConnectionString';

const TLS_BY_QUERY_VALUE: Readonly<Record<string, TlsMode | undefined>> = {
  disable: 'off',
  disabled: 'off',
  false: 'off',
  allow: 'required',
  prefer: 'required',
  preferred: 'required',
  require: 'required',
  required: 'required',
  true: 'required',
  'verify-ca': 'verified',
  verify_ca: 'verified',
  'verify-full': 'verified',
  verify_identity: 'verified',
};

const TLS_QUERY_KEYS = ['sslmode', 'ssl-mode', 'ssl_mode', 'ssl'];
// Strings copied from Java tools start with jdbc:, and JDBC drivers take the credentials as parameters.
const JDBC_PREFIX = /^jdbc:/i;
const USER_PARAMETERS = ['user', 'username'];
const PASSWORD_PARAMETER = 'password';

export function parseConnectionString(text: string): ParsedConnectionString | undefined {
  const trimmed = text.trim().replace(JDBC_PREFIX, '');
  return readDriverConnectionString(trimmed) ?? readUrl(trimmed);
}

function readUrl(text: string): ParsedConnectionString | undefined {
  const url = parseUrl(text);
  const driver = url ? findDriverByScheme(url.protocol.replace(/:$/, '')) : undefined;
  if (!url || !driver || !url.hostname) {
    return undefined;
  }
  const password = url.password ? decodeURIComponent(url.password) : (url.searchParams.get(PASSWORD_PARAMETER) ?? undefined);
  return {
    kind: driver.id,
    host: url.hostname.replace(/^\[|\]$/g, ''),
    port: url.port || String(driver.defaultPort),
    user: decodeURIComponent(url.username) || (USER_PARAMETERS.map((name) => url.searchParams.get(name)).find(Boolean) ?? ''),
    password,
    // The first segment of the path names the database; Trino adds the schema after it, as in /tpch/tiny.
    database: decodeURIComponent(url.pathname.split('/')[1] ?? ''),
    tlsMode: readTlsMode(url),
    options: readConnectionStringOptions(url, driver.connectionOptions ?? []),
  };
}

function parseUrl(text: string): URL | undefined {
  try {
    return new URL(text);
  } catch (error) {
    return error instanceof TypeError ? undefined : rethrow(error);
  }
}

function rethrow(error: unknown): never {
  throw error;
}

function readTlsMode(url: URL): TlsMode | undefined {
  const key = TLS_QUERY_KEYS.find((candidate) => url.searchParams.has(candidate));
  return key ? TLS_BY_QUERY_VALUE[(url.searchParams.get(key) ?? '').toLowerCase()] : undefined;
}
