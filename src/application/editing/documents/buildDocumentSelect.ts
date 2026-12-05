import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TableRowSelection } from '../model/tableFilters';
import { buildDocumentFilter } from './buildDocumentFilter';
import { buildDocumentSort } from './buildDocumentSort';
import { toDocumentStatement } from './toDocumentStatement';

// Every document that matches the selection, for exports, without paging.
export function buildDocumentSelect(table: TableDefinition, selection: TableRowSelection): ParameterizedStatement {
  const columns = table.columns.map((column) => column.name);
  return toDocumentStatement({ op: 'find', collection: table.name, filter: buildDocumentFilter(table, selection), sort: buildDocumentSort(selection), columns });
}
