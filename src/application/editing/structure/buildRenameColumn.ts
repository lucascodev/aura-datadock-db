import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { quoteIdentifier } from '../../../drivers/catalog/quoteIdentifier';
import { quoteTable } from '../../../drivers/catalog/quoteTable';
import type { TableLocation } from '../model/TableLocation';

export function buildRenameColumn(kind: DriverId, table: TableLocation, column: string, newName: string): string {
  return `${getDriver(kind).dialect.renameColumn(quoteTable(kind, table), quoteIdentifier(kind, column), quoteIdentifier(kind, newName))};`;
}
