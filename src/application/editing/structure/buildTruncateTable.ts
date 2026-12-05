import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';
import { quoteTable } from '../../../drivers/catalog/quoteTable';
import type { TableLocation } from '../model/TableLocation';

export function buildTruncateTable(kind: DriverId, table: TableLocation): string {
  return `${getSqlDialect(kind).truncateTable(quoteTable(kind, table))};`;
}
