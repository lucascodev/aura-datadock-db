import type { IbmDbColumn } from '../model/IbmDbModule';

export function toDb2TypeName(column: IbmDbColumn): string {
  const name = column.SQL_DESC_TYPE_NAME;
  return name === 'DECIMAL' ? `DECIMAL(${column.SQL_DESC_PRECISION}, ${column.SQL_DESC_SCALE})` : name;
}
