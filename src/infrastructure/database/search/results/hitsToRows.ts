import { DOCUMENT_ID_FIELD } from '../../../../domain/database/constants/documentIdField';
import type { SearchRows } from '../model/SearchRows';
import { toCellValue } from './toCellValue';

interface Hit {
  readonly _index: string;
  readonly _id: string;
  readonly _source?: Record<string, unknown>;
}

const INDEX_FIELD = '_index';

// The _id, the index when the hits come from several, then the fields of _source: the ones the request asked for,
// in its order, or else every field found, in the order it first appears.
export function hitsToRows(hits: readonly Hit[], requestedFields?: readonly string[]): SearchRows {
  const fields = requestedFields ?? [...new Set(hits.flatMap((hit) => Object.keys(hit._source ?? {})))];
  const showsIndex = new Set(hits.map((hit) => hit._index)).size > 1;
  const columns = [DOCUMENT_ID_FIELD, ...(showsIndex ? [INDEX_FIELD] : []), ...fields];
  const rows = hits.map((hit) => [hit._id, ...(showsIndex ? [hit._index] : []), ...fields.map((field) => toCellValue(hit._source?.[field]))]);
  return { columns, rows };
}
