import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import { quoteIdentifier } from '../../../../drivers/catalog/quoteIdentifier';
import { toSqlLiteral } from '../../../../application/sql/building/toSqlLiteral';
import type { TrinoRecordReader } from '../model/TrinoRecordReader';

// Trino knows no keys or indexes of its own: what each catalog exposes is tables, views and their columns.
function toColumn(row: Record<string, unknown>): TableColumn {
  return {
    name: String(row.column_name),
    dataType: String(row.data_type),
    nullable: row.is_nullable !== 'NO',
    isPrimaryKey: false,
    defaultValue: row.column_default === null || row.column_default === undefined ? undefined : String(row.column_default),
  };
}

function groupColumns(rows: readonly Record<string, unknown>[]): Map<string, TableColumn[]> {
  const byTable = new Map<string, TableColumn[]>();
  for (const row of rows) {
    const table = String(row.table_name);
    byTable.set(table, [...(byTable.get(table) ?? []), toColumn(row)]);
  }
  return byTable;
}

export async function readTrinoSchema(read: TrinoRecordReader, kind: DriverId, catalog: string, namespace: string): Promise<NamespaceSchema> {
  const information = `${quoteIdentifier(kind, catalog)}.information_schema`;
  const schema = toSqlLiteral(kind, namespace);
  const [tableRows, columnRows] = await Promise.all([
    read(`SELECT table_name, table_type FROM ${information}.tables WHERE table_schema = ${schema} ORDER BY table_name`),
    read(`SELECT table_name, column_name, data_type, is_nullable, column_default FROM ${information}.columns WHERE table_schema = ${schema} ORDER BY table_name, ordinal_position`),
  ]);
  const columns = groupColumns(columnRows);
  const tables = tableRows.map((row): TableDefinition => ({
    namespace,
    name: String(row.table_name),
    kind: row.table_type === 'VIEW' ? 'view' : 'table',
    columns: columns.get(String(row.table_name)) ?? [],
    primaryKey: [],
    foreignKeys: [],
    indexes: [],
  }));
  return { kind, namespace, tables };
}
