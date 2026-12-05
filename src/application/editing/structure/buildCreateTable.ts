import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';
import { quoteIdentifier } from '../../../drivers/catalog/quoteIdentifier';
import { quoteTable } from '../../../drivers/catalog/quoteTable';
import type { TableLocation } from '../model/TableLocation';

export function buildCreateTable(kind: DriverId, table: TableLocation): string {
  const { autoIncrementPrimaryKey } = getSqlDialect(kind);
  return `CREATE TABLE ${quoteTable(kind, table)} (\n  ${quoteIdentifier(kind, 'id')} ${autoIncrementPrimaryKey}\n);`;
}
