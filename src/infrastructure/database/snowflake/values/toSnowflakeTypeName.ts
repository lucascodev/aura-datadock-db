import type { SnowflakeColumn } from '../model/SnowflakeColumn';

// The SQL API names types by how it sends them, as fixed for NUMBER; the grid shows the names of Snowflake SQL.
const TYPE_NAMES: Readonly<Record<string, string>> = { fixed: 'NUMBER', real: 'FLOAT', text: 'VARCHAR' };

export function toSnowflakeTypeName(column: SnowflakeColumn): string {
  const name = TYPE_NAMES[column.type] ?? column.type.toUpperCase();
  return column.type === 'fixed' && column.precision ? `${name}(${column.precision}, ${column.scale ?? 0})` : name;
}
