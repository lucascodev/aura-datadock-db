import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TablePageRequest } from '../model/tableFilters';
import type { TablePageQuery } from '../model/TablePageQuery';
import { buildDocumentFilter } from './buildDocumentFilter';
import { buildDocumentSort } from './buildDocumentSort';
import { toDocumentStatement } from './toDocumentStatement';

export function buildDocumentPageQuery(table: TableDefinition, request: TablePageRequest): TablePageQuery {
  const filter = buildDocumentFilter(table, request);
  const columns = table.columns.map((column) => column.name);
  return {
    page: toDocumentStatement({ op: 'find', collection: table.name, filter, sort: buildDocumentSort(request), skip: request.offset, limit: request.limit, columns }),
    count: toDocumentStatement({ op: 'count', collection: table.name, filter }),
  };
}
