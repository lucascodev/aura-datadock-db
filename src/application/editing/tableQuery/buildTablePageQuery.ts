import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { quoteTable } from '../../../drivers/catalog/quoteTable';
import { toStatement } from '../../sql/building/toStatement';
import type { TablePageRequest } from '../model/tableFilters';
import type { TablePageQuery } from '../model/TablePageQuery';
import { l10n } from '../../../domain/i18n/translation/l10n';
import { buildWhere } from './buildWhere';
import { buildOrderBy } from './buildOrderBy';

export function buildTablePageQuery(table: TableDefinition, kind: DriverId, request: TablePageRequest): TablePageQuery {
  assertRowWindow(request.offset, request.limit);
  const from = quoteTable(kind, table);
  const where = buildWhere(table, kind, request);
  const orderBy = buildOrderBy(table, kind, request);
  const dialect = getSqlDialect(kind);
  // Without OFFSET, the page reads the rows before it too, and the adapter drops them.
  const skipsInQuery = dialect.canSkipRows !== false;
  const pageClause = dialect.pageClause(skipsInQuery ? request.limit : request.offset + request.limit, skipsInQuery ? request.offset : 0, orderBy.length > 0);
  const suffix = where.length > 0 ? (dialect.filterSuffix ?? '') : '';
  const page = toStatement(kind, [`SELECT * FROM ${from}`, ...where, orderBy, pageClause, suffix]);

  return {
    page: skipsInQuery || request.offset === 0 ? page : { ...page, skipRows: request.offset },
    count: toStatement(kind, [`SELECT COUNT(*) FROM ${from}`, ...where, suffix]),
  };
}

function assertRowWindow(offset: number, limit: number): void {
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit <= 0) {
    throw new Error(l10n.t('Invalid page of rows.'));
  }
}
