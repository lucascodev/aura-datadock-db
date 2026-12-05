import type { SqlServerMetadataEvent } from '../model/SqlServerColumn';

// tedious names nullable fixed types with an N suffix (IntN, DateTimeN); the suffix says nothing about the column.
function toTypeName(tediousName: string): string {
  return tediousName.replace(/([a-z0-9])N$/, '$1').toLowerCase();
}

export function toColumnTypes(metadata: SqlServerMetadataEvent): string[] {
  const columns = Array.isArray(metadata) ? metadata : Object.values(metadata);
  return columns.map((column) => toTypeName(column.type.name));
}
