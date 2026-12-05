import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { ForeignKey } from '../../../../domain/schema/model/ForeignKey';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { TableIndex } from '../../../../domain/schema/model/TableIndex';
import type { DuckDbRecordReader } from '../model/DuckDbRecordReader';

const IN_SCHEMA = 'database_name = current_database() AND schema_name = $1';
const LIST_TABLES_SQL = `SELECT table_name AS name, 'table' AS kind, NULL AS definition FROM duckdb_tables() WHERE ${IN_SCHEMA} AND NOT internal
  UNION ALL SELECT view_name, 'view', sql FROM duckdb_views() WHERE ${IN_SCHEMA} AND NOT internal ORDER BY 1`;
const LIST_COLUMNS_SQL = `SELECT table_name, column_name, data_type, is_nullable, column_default FROM duckdb_columns() WHERE ${IN_SCHEMA} ORDER BY table_name, column_index`;
const LIST_CONSTRAINTS_SQL = `SELECT table_name, constraint_name, constraint_type, constraint_column_names, referenced_table, referenced_column_names
  FROM duckdb_constraints() WHERE ${IN_SCHEMA} AND constraint_type IN ('PRIMARY KEY', 'UNIQUE', 'FOREIGN KEY') ORDER BY table_name, constraint_index`;

type Row = Record<string, unknown>;

function groupBy(rows: readonly Row[], key: string): Map<string, Row[]> {
  const groups = new Map<string, Row[]>();
  rows.forEach((row) => groups.set(String(row[key]), [...(groups.get(String(row[key])) ?? []), row]));
  return groups;
}

function toColumn(row: Row, primaryKey: readonly string[]): TableColumn {
  const name = String(row.column_name);
  return {
    name,
    dataType: String(row.data_type),
    nullable: row.is_nullable === true || row.is_nullable === 'YES',
    isPrimaryKey: primaryKey.includes(name),
    defaultValue: row.column_default === null || row.column_default === undefined ? undefined : String(row.column_default),
  };
}

function toKeys(namespace: string, table: string, constraints: readonly Row[]): { primaryKey: string[]; foreignKeys: ForeignKey[]; indexes: TableIndex[] } {
  const columnsOf = (row: Row, field: string) => (Array.isArray(row[field]) ? (row[field] as unknown[]).map(String) : []);
  const primary = constraints.find((row) => row.constraint_type === 'PRIMARY KEY');
  const keys = constraints.filter((row) => row.constraint_type !== 'FOREIGN KEY');
  return {
    primaryKey: primary ? columnsOf(primary, 'constraint_column_names') : [],
    foreignKeys: constraints
      .filter((row) => row.constraint_type === 'FOREIGN KEY')
      .map((row) => ({ name: String(row.constraint_name), columns: columnsOf(row, 'constraint_column_names'), referencedNamespace: namespace, referencedTable: String(row.referenced_table), referencedColumns: columnsOf(row, 'referenced_column_names') })),
    indexes: keys.map((row) => ({ name: String(row.constraint_name ?? `${table}_key`), columns: columnsOf(row, 'constraint_column_names'), isUnique: true, isPrimary: row.constraint_type === 'PRIMARY KEY' })),
  };
}

// Tables, views and their keys come from the duckdb_* catalog functions of the database the file holds.
export async function readDuckDbSchema(read: DuckDbRecordReader, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const [tableRows, columnRows, constraintRows] = await Promise.all([read(LIST_TABLES_SQL, [namespace]), read(LIST_COLUMNS_SQL, [namespace]), read(LIST_CONSTRAINTS_SQL, [namespace])]);
  const columns = groupBy(columnRows, 'table_name');
  const constraints = groupBy(constraintRows, 'table_name');
  const tables = tableRows.map((row): TableDefinition => {
    const name = String(row.name);
    const keys = toKeys(namespace, name, constraints.get(name) ?? []);
    return {
      namespace,
      name,
      kind: row.kind === 'view' ? 'view' : 'table',
      columns: (columns.get(name) ?? []).map((column) => toColumn(column, keys.primaryKey)),
      ...keys,
      viewDefinition: row.definition ? String(row.definition) : undefined,
    };
  });
  return { kind, namespace, tables };
}
