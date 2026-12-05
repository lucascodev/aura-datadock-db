import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';
import { DOCUMENT_ID_FIELD } from '../../../domain/database/constants/documentIdField';
import type { TableColumn } from '../../../domain/schema/model/TableColumn';

// A document keeps its _id for life, and binary fields cannot be typed as text; the other fields take any value.
const BINARY_DOCUMENT_TYPE = 'binData';

export function isColumnEditable(column: TableColumn, kind: DriverId): boolean {
  if (getDriver(kind).dataModel === 'document') {
    return column.name !== DOCUMENT_ID_FIELD && column.dataType !== BINARY_DOCUMENT_TYPE;
  }
  const isAlwaysGenerated = column.generationClause?.includes('ALWAYS') ?? false;
  return !column.isComputed && !isAlwaysGenerated && !getSqlDialect(kind).isBinaryType(column.dataType);
}
