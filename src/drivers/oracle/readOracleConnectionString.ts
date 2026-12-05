import type { ConnectionStringParts } from '../../domain/connection/model/ConnectionStringParts';

// The JDBC thin form, oracle:thin:@//host:1521/FREEPDB1 (jdbc: is removed before), with the user and password
// before the @ as in oracle:thin:app/secret@host:1521/FREEPDB1. A colon before the last part names a SID instead.
const JDBC_THIN = /^oracle:thin:(?:([^/@]+)\/([^@]*))?@(?:\/\/)?([^:/?]+)(?::(\d+))?[/:]([^?/]+)/i;

export function readOracleConnectionString(text: string): ConnectionStringParts | undefined {
  const match = JDBC_THIN.exec(text.trim());
  if (!match) {
    return undefined;
  }
  const [, user, password, host, port, database] = match;
  return { host, port, user, password: password || undefined, database };
}
