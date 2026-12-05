import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { HTTP_OK } from '../../constants/httpOk';
import type { SearchClient } from '../client/SearchClient';
import type { SearchFlavor } from '../model/SearchFlavor';
import type { SearchRows } from '../model/SearchRows';
import { sqlToRows } from '../results/sqlToRows';
import { toSearchRows } from '../results/toSearchRows';

// A SQL reply holds one page and a cursor for the next; pages are read up to the row limit, and a cursor left
// open is closed so the server frees it.
export async function readSqlPages(client: SearchClient, flavor: SearchFlavor, request: SearchRequest, maxRows: number, signal: AbortSignal): Promise<SearchRows & { truncated: boolean }> {
  const body = await client.read(request, signal);
  const first = sqlToRows(body);
  if (!first) {
    const rows = toSearchRows({ status: HTTP_OK, body });
    return { ...rows, truncated: false };
  }
  const rows = [...first.rows];
  let cursor = first.cursor;
  while (cursor && rows.length <= maxRows) {
    const page = sqlToRows(await client.readJson('POST', request.path, { cursor }, signal));
    rows.push(...(page?.rows ?? []));
    cursor = page?.cursor;
  }
  if (cursor) {
    await client.readJson('POST', `${flavor.sqlPath}/close`, { cursor });
  }
  return { ...first, rows: rows.slice(0, maxRows), cursor: undefined, truncated: rows.length > maxRows || cursor !== undefined };
}
