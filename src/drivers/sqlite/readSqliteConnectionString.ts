import type { ConnectionStringParts } from '../../domain/connection/model/ConnectionStringParts';

// sqlite:///C:/data/shop.db, sqlite:shop.db and file:shop.db all name the file of the database.
const SQLITE_STRING = /^(?:sqlite|file):(?:\/\/)?(.+)$/i;

export function readSqliteConnectionString(text: string): ConnectionStringParts | undefined {
  const match = SQLITE_STRING.exec(text.trim());
  if (!match) {
    return undefined;
  }
  const path = decodeURIComponent(match[1].replace(/\?.*$/, ''));
  // On Windows a URL path starts with a slash before the drive letter: /C:/data/shop.db.
  return { host: '', database: /^\/[A-Za-z]:/.test(path) ? path.slice(1) : path };
}
