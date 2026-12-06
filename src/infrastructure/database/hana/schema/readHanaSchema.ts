import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import { LIST_HANA_COLUMNS_SQL, LIST_HANA_FOREIGN_KEYS_SQL, LIST_HANA_INDEXES_SQL, LIST_HANA_PRIMARY_KEYS_SQL, LIST_HANA_TABLES_SQL, LIST_HANA_VIEW_DEFINITIONS_SQL } from '../constants/hanaCatalogQueries';
import type { HanaRecordReader } from '../model/HanaRecordReader';
import { toHanaKeys } from './toHanaKeys';
import { groupRecordsBy } from '../../catalog/groupRecordsBy';

type Row = Record<string, unknown>;

const SIZED_TYPES = new Set(['VARCHAR', 'NVARCHAR', 'CHAR', 'NCHAR', 'VARBINARY', 'BINARY', 'ALPHANUM']);

// The type as it is written in DDL: NVARCHAR(100), DECIMAL(15, 2), and DECIMAL alone for a floating decimal.
function formatType(row: Row): string {
  const type = String(row.DATA_TYPE_NAME);
  if (SIZED_TYPES.has(type) && row.LENGTH !== null) {
    return `${type}(${String(row.LENGTH)})`;
  }
  return type === 'DECIMAL' && row.SCALE !== null ? `DECIMAL(${String(row.LENGTH)}, ${String(row.SCALE)})` : type;
}

function toColumn(row: Row, primaryKey: readonly string[]): TableColumn {
  const name = String(row.COLUMN_NAME);
  const generation = row.GENERATION_TYPE === null || row.GENERATION_TYPE === undefined ? undefined : String(row.GENERATION_TYPE);
  const isComputed = generation === 'ALWAYS AS';
  return {
    name,
    dataType: formatType(row),
    nullable: row.IS_NULLABLE === 'TRUE',
    isPrimaryKey: primaryKey.includes(name),
    defaultValue: row.DEFAULT_VALUE === null || row.DEFAULT_VALUE === undefined ? undefined : String(row.DEFAULT_VALUE),
    generationClause: isComputed ? `GENERATED ALWAYS AS (${String(row.GENERATED_ALWAYS_AS)})` : generation && `GENERATED ${generation}`,
    isComputed,
  };
}

// HANA names are upper case unless they were created quoted, and the catalog returns them as stored.
export async function readHanaSchema(read: HanaRecordReader, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const [tableRows, columnRows, primaryRows, foreignRows, indexRows, viewRows] = await Promise.all([
    read(LIST_HANA_TABLES_SQL, [namespace, namespace]),
    read(LIST_HANA_COLUMNS_SQL, [namespace, namespace]),
    read(LIST_HANA_PRIMARY_KEYS_SQL, [namespace]),
    read(LIST_HANA_FOREIGN_KEYS_SQL, [namespace]),
    read(LIST_HANA_INDEXES_SQL, [namespace]),
    read(LIST_HANA_VIEW_DEFINITIONS_SQL, [namespace]),
  ]);
  const [columns, primaries, foreigns, indexes] = [groupRecordsBy(columnRows, 'TABLE_NAME'), groupRecordsBy(primaryRows, 'TABLE_NAME'), groupRecordsBy(foreignRows, 'TABLE_NAME'), groupRecordsBy(indexRows, 'TABLE_NAME')];
  const views = new Map(viewRows.map((row) => [String(row.VIEW_NAME), row.DEFINITION === null ? undefined : String(row.DEFINITION)]));
  const tables = tableRows.map((row): TableDefinition => {
    const name = String(row.NAME);
    const keys = toHanaKeys(primaries.get(name) ?? [], foreigns.get(name) ?? [], indexes.get(name) ?? []);
    return { namespace, name, kind: row.KIND === 'view' ? 'view' : 'table', columns: (columns.get(name) ?? []).map((column) => toColumn(column, keys.primaryKey)), viewDefinition: views.get(name), ...keys };
  });
  return { kind, namespace, tables };
}
