import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { quoteTable } from '../../../drivers/catalog/quoteTable';
import type { TableLocation } from '../model/TableLocation';

export function buildTruncateTable(kind: DriverId, table: TableLocation): string {
  return `${getDriver(kind).dialect.truncateTable(quoteTable(kind, table))};`;
}
