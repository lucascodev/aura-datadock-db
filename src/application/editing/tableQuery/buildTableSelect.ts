import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { quoteTable } from '../../../drivers/catalog/quoteTable';
import { toStatement } from '../../sql/building/toStatement';
import type { TableRowSelection } from '../model/tableFilters';
import { buildWhere } from './buildWhere';
import { buildOrderBy } from './buildOrderBy';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';

export function buildTableSelect(table: TableDefinition, kind: DriverId, selection: TableRowSelection): ParameterizedStatement {
  const where = buildWhere(table, kind, selection);
  const suffix = where.length > 0 ? (getSqlDialect(kind).filterSuffix ?? '') : '';
  return toStatement(kind, [`SELECT * FROM ${quoteTable(kind, table)}`, ...where, buildOrderBy(table, kind, selection), suffix]);
}
