import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TablePageRequest } from '../model/tableFilters';
import type { TablePageQuery } from '../model/TablePageQuery';
import { buildSearchQuery } from './buildSearchQuery';
import { buildSearchSelect } from './buildSearchSelect';
import { searchPath } from './searchPath';
import { toSearchStatement } from './toSearchStatement';

// A page is a search from an offset; the count asks _count, which has no limit of 10,000 hits.
export function buildSearchPageQuery(table: TableDefinition, request: TablePageRequest): TablePageQuery {
  return {
    page: buildSearchSelect(table, request, { from: request.offset, size: request.limit }),
    count: toSearchStatement('POST', searchPath(table.name, '_count'), { query: buildSearchQuery(table, request) }),
  };
}
