import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TablePageRequest } from '../model/tableFilters';
import type { TablePageQuery } from '../model/TablePageQuery';
import { toKeyQuery } from './toKeyQuery';
import { toKeyStatement } from './toKeyStatement';

// SCAN has no offset, so a page reads the names of every matching key and keeps the slice of the page.
export function buildKeyPageQuery(table: TableDefinition, request: TablePageRequest): TablePageQuery {
  const query = toKeyQuery(table, request);
  return {
    page: toKeyStatement({ op: 'scan', ...query, offset: request.offset, limit: request.limit }),
    count: toKeyStatement({ op: 'count', ...query }),
  };
}
