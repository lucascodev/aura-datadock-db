import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { CassandraRecordReader } from '../model/CassandraRecordReader';

const LIST_TABLES_CQL = 'SELECT table_name FROM system_schema.tables WHERE keyspace_name = ?';
const LIST_VIEWS_CQL = 'SELECT view_name FROM system_schema.views WHERE keyspace_name = ?';
const LIST_COLUMNS_CQL = 'SELECT table_name, column_name, kind, position, type FROM system_schema.columns WHERE keyspace_name = ?';
const LIST_INDEXES_CQL = 'SELECT table_name, index_name, options FROM system_schema.indexes WHERE keyspace_name = ?';
// The partition key decides where a row lives and the clustering key orders the rows of a partition.
const KEY_KINDS = ['partition_key', 'clustering'];

type Row = Record<string, unknown>;

function primaryKeyOf(columns: readonly Row[]): string[] {
  return KEY_KINDS.flatMap((kind) => columns.filter((column) => column.kind === kind).sort((a, b) => Number(a.position) - Number(b.position)).map((column) => String(column.column_name)));
}

function toColumn(row: Row, primaryKey: readonly string[]): TableColumn {
  const name = String(row.column_name);
  return { name, dataType: String(row.type), nullable: !primaryKey.includes(name), isPrimaryKey: primaryKey.includes(name) };
}

// The key columns first, in key order, as cqlsh shows a table; the rest by name.
function orderColumns(columns: readonly Row[], primaryKey: readonly string[]): Row[] {
  const keyColumns = primaryKey.flatMap((name) => columns.filter((column) => column.column_name === name));
  const others = columns.filter((column) => !primaryKey.includes(String(column.column_name))).sort((a, b) => String(a.column_name).localeCompare(String(b.column_name)));
  return [...keyColumns, ...others];
}

function groupBy(rows: readonly Row[]): Map<string, Row[]> {
  const groups = new Map<string, Row[]>();
  rows.forEach((row) => groups.set(String(row.table_name), [...(groups.get(String(row.table_name)) ?? []), row]));
  return groups;
}

// Tables, materialized views, their keys and secondary indexes come from system_schema; CQL has no foreign keys.
export async function readCassandraSchema(read: CassandraRecordReader, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const [tableRows, viewRows, columnRows, indexRows] = await Promise.all([LIST_TABLES_CQL, LIST_VIEWS_CQL, LIST_COLUMNS_CQL, LIST_INDEXES_CQL].map((cql) => read(cql, [namespace])));
  const columns = groupBy(columnRows);
  const indexes = groupBy(indexRows);
  // ScyllaDB keeps each secondary index in a materialized view named after it, which is no table of the user.
  const indexViews = new Set(indexRows.map((row) => `${String(row.index_name)}_index`));
  const views = viewRows.map((row) => String(row.view_name)).filter((name) => !indexViews.has(name));
  const entries = [...tableRows.map((row) => [String(row.table_name), 'table'] as const), ...views.map((name) => [name, 'view'] as const)];
  const tables = entries
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, tableKind]): TableDefinition => {
      const tableColumns = columns.get(name) ?? [];
      const primaryKey = primaryKeyOf(tableColumns);
      return {
        namespace,
        name,
        kind: tableKind,
        columns: orderColumns(tableColumns, primaryKey).map((column) => toColumn(column, primaryKey)),
        primaryKey,
        foreignKeys: [],
        indexes: (indexes.get(name) ?? []).map((row) => ({ name: String(row.index_name), columns: [String((row.options as Record<string, string> | null)?.target ?? '')], isUnique: false, isPrimary: false })),
      };
    });
  return { kind, namespace, tables };
}
