import type { ColumnMetadata } from 'hdb';
import { HANA_TYPE_NAMES } from '../constants/hanaTypeNames';

const SIZED_TYPES = new Set(['CHAR', 'VARCHAR', 'NCHAR', 'NVARCHAR', 'BINARY', 'VARBINARY', 'ALPHANUM']);
// A DECIMAL without precision is a floating decimal, which the protocol marks with this fraction.
const FLOATING_DECIMAL_FRACTION = 32767;

export function toHanaTypeName(column: ColumnMetadata): string {
  const name = HANA_TYPE_NAMES[column.dataType] ?? `TYPE ${column.dataType}`;
  if (SIZED_TYPES.has(name) && column.length) {
    return `${name}(${column.length})`;
  }
  return name === 'DECIMAL' && column.length && column.fraction !== FLOATING_DECIMAL_FRACTION ? `${name}(${column.length}, ${column.fraction ?? 0})` : name;
}
