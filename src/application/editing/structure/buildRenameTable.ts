import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';
import { quoteIdentifier } from '../../../drivers/catalog/quoteIdentifier';
import { quoteTable } from '../../../drivers/catalog/quoteTable';
import type { TableLocation } from '../model/TableLocation';

export function buildRenameTable(kind: DriverId, table: TableLocation, newName: string): string {
  const { renameTable } = getSqlDialect(kind);
  return `${renameTable(quoteTable(kind, table), quoteIdentifier(kind, table.namespace), quoteIdentifier(kind, newName))};`;
}
