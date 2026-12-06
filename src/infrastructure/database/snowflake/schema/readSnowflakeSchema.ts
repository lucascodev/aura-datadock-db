import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import { quoteIdentifier } from '../../../../drivers/catalog/quoteIdentifier';
import type { SnowflakeRecordReader } from '../model/SnowflakeRecordReader';
import { readSnowflakeKeys } from './readSnowflakeKeys';

const VIEW_TYPES = new Set(['VIEW', 'MATERIALIZED VIEW']);

// INFORMATION_SCHEMA calls VARCHAR TEXT and leaves the size of numbers apart; the type shows both as written in SQL.
function toDataType(row: Record<string, unknown>): string {
  if (row.data_type === 'NUMBER' && row.numeric_precision !== null && row.numeric_precision !== undefined) {
    return `NUMBER(${String(row.numeric_precision)}, ${String(row.numeric_scale ?? 0)})`;
  }
  if (row.data_type === 'TEXT' && row.character_maximum_length !== null && row.character_maximum_length !== undefined) {
    return `VARCHAR(${String(row.character_maximum_length)})`;
  }
  return String(row.data_type);
}

function groupColumns(rows: readonly Record<string, unknown>[], primaryKeys: ReadonlyMap<string, readonly string[]>): Map<string, TableColumn[]> {
  const byTable = new Map<string, TableColumn[]>();
  for (const row of rows) {
    const table = String(row.table_name);
    const column: TableColumn = {
      name: String(row.column_name),
      dataType: toDataType(row),
      nullable: row.is_nullable !== 'NO',
      isPrimaryKey: primaryKeys.get(table)?.includes(String(row.column_name)) ?? false,
      defaultValue: row.column_default === null || row.column_default === undefined ? undefined : String(row.column_default),
    };
    byTable.set(table, [...(byTable.get(table) ?? []), column]);
  }
  return byTable;
}

// The tables, views and columns of a schema come from INFORMATION_SCHEMA of its database; the keys from SHOW.
export async function readSnowflakeSchema(read: SnowflakeRecordReader, kind: DriverId, database: string, namespace: string): Promise<NamespaceSchema> {
  const information = `${quoteIdentifier(kind, database)}.INFORMATION_SCHEMA`;
  const [tableRows, columnRows, viewRows, keys] = await Promise.all([
    read(`SELECT table_name, table_type FROM ${information}.TABLES WHERE table_schema = ? ORDER BY table_name`, [namespace]),
    read(`SELECT table_name, column_name, data_type, is_nullable, column_default, numeric_precision, numeric_scale, character_maximum_length FROM ${information}.COLUMNS WHERE table_schema = ? ORDER BY table_name, ordinal_position`, [namespace]),
    read(`SELECT table_name, view_definition FROM ${information}.VIEWS WHERE table_schema = ?`, [namespace]),
    readSnowflakeKeys(read, `${quoteIdentifier(kind, database)}.${quoteIdentifier(kind, namespace)}`),
  ]);
  const columns = groupColumns(columnRows, keys.primaryKeys);
  const views = new Map(viewRows.map((row) => [String(row.table_name), row.view_definition === null ? undefined : String(row.view_definition)]));
  const tables = tableRows.map((row): TableDefinition => ({
    namespace,
    name: String(row.table_name),
    kind: VIEW_TYPES.has(String(row.table_type)) ? 'view' : 'table',
    columns: columns.get(String(row.table_name)) ?? [],
    primaryKey: keys.primaryKeys.get(String(row.table_name)) ?? [],
    foreignKeys: keys.foreignKeys.get(String(row.table_name)) ?? [],
    indexes: [],
    viewDefinition: views.get(String(row.table_name)),
  }));
  return { kind, namespace, tables };
}
