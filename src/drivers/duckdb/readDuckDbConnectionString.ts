import type { ConnectionStringParts } from '../../domain/connection/model/ConnectionStringParts';

// duckdb:///C:/data/shop.duckdb and duckdb:shop.duckdb name the file of the database.
const DUCKDB_STRING = /^duckdb:(?:\/\/)?(.+)$/i;

export function readDuckDbConnectionString(text: string): ConnectionStringParts | undefined {
  const match = DUCKDB_STRING.exec(text.trim());
  if (!match) {
    return undefined;
  }
  const path = decodeURIComponent(match[1].replace(/\?.*$/, ''));
  // On Windows a URL path starts with a slash before the drive letter: /C:/data/shop.duckdb.
  return { host: '', database: /^\/[A-Za-z]:/.test(path) ? path.slice(1) : path };
}
