import type { JsonValue } from '../../../domain/database/model/JsonValue';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import { DOCUMENT_ID_FIELD } from '../../../domain/database/constants/documentIdField';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TableRowSelection } from '../model/tableFilters';
import { buildSearchQuery } from './buildSearchQuery';
import { buildSearchSort } from './buildSearchSort';
import { searchPath } from './searchPath';
import { toSearchStatement } from './toSearchStatement';

// Every document that matches the selection, for exports: the adapter reads it page after page. The fields of the
// mapping are asked for by name, so the columns come in the order of the screen.
export function buildSearchSelect(table: TableDefinition, selection: TableRowSelection, paging: { readonly [key: string]: JsonValue } = {}): ParameterizedStatement {
  const fields = table.columns.map((column) => column.name).filter((name) => name !== DOCUMENT_ID_FIELD);
  const sort = buildSearchSort(table, selection);
  const body = { ...paging, query: buildSearchQuery(table, selection), ...(sort ? { sort } : {}), ...(fields.length > 0 ? { _source: fields } : {}) };
  return toSearchStatement('POST', searchPath(table.name, '_search'), body);
}
