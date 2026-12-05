import type { SqlServerMetadataEvent } from '../model/SqlServerColumn';

export function toColumnNames(metadata: SqlServerMetadataEvent): string[] {
  const columns = Array.isArray(metadata) ? metadata : Object.values(metadata);
  return columns.map((column) => column.colName);
}
