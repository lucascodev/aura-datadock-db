import type { JsonValue } from '../../../domain/database/model/JsonValue';
import { DOCUMENT_ID_FIELD } from '../../../domain/database/constants/documentIdField';
import type { TableRowSelection } from '../model/tableFilters';

const ASCENDING = 1;
const DESCENDING = -1;

// _id breaks ties, so paging never repeats or skips a document.
export function buildDocumentSort(selection: TableRowSelection): { readonly [key: string]: JsonValue } {
  const sort = selection.sort ? { [selection.sort.column]: selection.sort.isDescending ? DESCENDING : ASCENDING } : {};
  return selection.sort?.column === DOCUMENT_ID_FIELD ? sort : { ...sort, [DOCUMENT_ID_FIELD]: ASCENDING };
}
