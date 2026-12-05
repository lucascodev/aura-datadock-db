import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';
import type { TableColumn } from '../../../domain/schema/model/TableColumn';

export function isColumnEditable(column: TableColumn, kind: DriverId): boolean {
  const isAlwaysGenerated = column.generationClause?.includes('ALWAYS') ?? false;
  return !column.isComputed && !isAlwaysGenerated && !getSqlDialect(kind).isBinaryType(column.dataType);
}
