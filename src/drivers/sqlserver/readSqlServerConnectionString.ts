import type { ConnectionStringParts } from '../../domain/connection/model/ConnectionStringParts';
import { readSqlServerPairs } from './readSqlServerPairs';
import { toSqlServerTlsMode } from './toSqlServerTlsMode';

const JDBC_PREFIX = /^sqlserver:\/\//i;
const SERVER_KEYS = ['server', 'data source', 'address', 'addr', 'network address'];
const DATABASE_KEYS = ['database', 'initial catalog', 'databasename'];
const USER_KEYS = ['user id', 'uid', 'user', 'username'];
const PASSWORD_KEYS = ['password', 'pwd'];
const PROTOCOL_PREFIX = /^(tcp|np|lpc):/i;

function pick(pairs: ReadonlyMap<string, string>, keys: readonly string[]): string | undefined {
  return keys.map((key) => pairs.get(key)).find((value) => value !== undefined && value !== '');
}

// "Server=tcp:host,1433" in ADO; "host:1433" or "host\INSTANCE" in JDBC.
function splitServer(server: string, separator: string): { readonly host: string; readonly port?: string } {
  const address = server.replace(PROTOCOL_PREFIX, '');
  const index = address.lastIndexOf(separator);
  return index === -1 ? { host: address } : { host: address.slice(0, index), port: address.slice(index + 1) };
}

// Reads the ADO.NET form (Server=...;Database=...) and the JDBC form (sqlserver://host:1433;databaseName=...).
export function readSqlServerConnectionString(text: string): ConnectionStringParts | undefined {
  const isJdbc = JDBC_PREFIX.test(text);
  const body = text.replace(JDBC_PREFIX, '');
  const firstSemicolon = body.indexOf(';');
  if (isJdbc && firstSemicolon === -1) {
    // Without properties it is a plain URL, which the URL reader understands, credentials included.
    return undefined;
  }
  const authority = isJdbc ? body.slice(0, firstSemicolon) : undefined;
  const pairs = readSqlServerPairs(isJdbc ? body.slice(firstSemicolon + 1) : body);
  const server = authority ?? pick(pairs, SERVER_KEYS);
  if (!server) {
    return undefined;
  }
  const { host, port } = splitServer(server, isJdbc ? ':' : ',');
  return {
    host,
    port: pairs.get('portnumber') ?? port,
    user: pick(pairs, USER_KEYS),
    password: pick(pairs, PASSWORD_KEYS),
    database: pick(pairs, DATABASE_KEYS),
    tlsMode: toSqlServerTlsMode(pairs.get('encrypt'), pairs.get('trustservercertificate')),
  };
}
