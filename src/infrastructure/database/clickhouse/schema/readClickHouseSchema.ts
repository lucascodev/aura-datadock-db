import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { ClickHouseRecordReader } from '../model/ClickHouseRecordReader';

const LIST_TABLES_SQL = 'SELECT name, engine FROM system.tables WHERE database = {p1:String} AND NOT is_temporary ORDER BY name';
const LIST_COLUMNS_SQL =
  'SELECT table, name, type, default_kind, default_expression, is_in_primary_key FROM system.columns WHERE database = {p1:String} ORDER BY table, position';
const VIEW_ENGINES = new Set(['View', 'MaterializedView', 'LiveView', 'WindowView']);
// MATERIALIZED and ALIAS columns are computed by ClickHouse and cannot be written.
const COMPUTED_KINDS = new Set(['MATERIALIZED', 'ALIAS', 'EPHEMERAL']);

function toColumn(row: Record<string, unknown>): TableColumn {
  const kind = String(row.default_kind ?? '');
  const expression = row.default_expression ? String(row.default_expression) : undefined;
  return {
    name: String(row.name),
    dataType: String(row.type),
    nullable: String(row.type).startsWith('Nullable('),
    isPrimaryKey: Number(row.is_in_primary_key) === 1,
    defaultValue: kind === 'DEFAULT' ? expression : undefined,
    generationClause: COMPUTED_KINDS.has(kind) && expression ? `${kind} ${expression}` : undefined,
    isComputed: COMPUTED_KINDS.has(kind),
  };
}

function groupColumns(rows: readonly Record<string, unknown>[]): Map<string, TableColumn[]> {
  const byTable = new Map<string, TableColumn[]>();
  for (const row of rows) {
    const table = String(row.table);
    byTable.set(table, [...(byTable.get(table) ?? []), toColumn(row)]);
  }
  return byTable;
}

// The primary key of a MergeTree table is its sorting key: it orders the rows but does not make them unique.
export async function readClickHouseSchema(read: ClickHouseRecordReader, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const [tableRows, columnRows] = await Promise.all([read(LIST_TABLES_SQL, [namespace]), read(LIST_COLUMNS_SQL, [namespace])]);
  const columns = groupColumns(columnRows);
  const tables = tableRows.map((row): TableDefinition => {
    const tableColumns = columns.get(String(row.name)) ?? [];
    return {
      namespace,
      name: String(row.name),
      kind: VIEW_ENGINES.has(String(row.engine)) ? 'view' : 'table',
      columns: tableColumns,
      primaryKey: tableColumns.filter((column) => column.isPrimaryKey).map((column) => column.name),
      foreignKeys: [],
      indexes: [],
    };
  });
  return { kind, namespace, tables };
}
