import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../../drivers/sql/getSqlDialect';
import type { TrinoPage } from '../model/TrinoOutcome';

// Trino sends VARBINARY as base64 text; the grid and the export show bytes as hex, so they go back to bytes.
export function toTrinoRows(kind: DriverId, page: TrinoPage): unknown[][] {
  const { isBinaryType } = getSqlDialect(kind);
  const binaryColumns = new Set(page.columnTypes.flatMap((type, index) => (isBinaryType(type) ? [index] : [])));
  if (binaryColumns.size === 0) {
    return page.rows.map((row) => [...row]);
  }
  return page.rows.map((row) => row.map((value, index) => (binaryColumns.has(index) && typeof value === 'string' ? Buffer.from(value, 'base64') : value)));
}
