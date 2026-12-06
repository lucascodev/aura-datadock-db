import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import { groupRecordsBy } from '../../catalog/groupRecordsBy';
import { LIST_DB2_COLUMNS_SQL, LIST_DB2_FOREIGN_KEYS_SQL, LIST_DB2_INDEXES_SQL, LIST_DB2_PRIMARY_KEYS_SQL, LIST_DB2_TABLES_SQL, LIST_DB2_VIEW_DEFINITIONS_SQL } from '../constants/db2CatalogQueries';
import type { Db2RecordReader } from '../model/Db2RecordReader';
import { toDb2Keys } from './toDb2Keys';

type Row = Record<string, unknown>;

const SIZED_TYPES = new Set(['VARCHAR', 'CHARACTER', 'VARGRAPHIC', 'GRAPHIC', 'BINARY', 'VARBINARY']);
// The catalog marks a column that is always computed with A and an identity column with Y.
const ALWAYS_GENERATED = 'A';
const IDENTITY = 'Y';

// The type as it is written in DDL: VARCHAR(100), DECIMAL(15, 2).
function formatType(row: Row): string {
  const type = String(row.TYPENAME).trim();
  if (SIZED_TYPES.has(type)) {
    return `${type}(${String(row.LENGTH)})`;
  }
  return type === 'DECIMAL' ? `DECIMAL(${String(row.LENGTH)}, ${String(row.SCALE)})` : type;
}

function toColumn(row: Row, primaryKey: readonly string[]): TableColumn {
  const name = String(row.COLNAME);
  const isIdentity = row.IDENTITY === IDENTITY;
  const isComputed = row.GENERATED === ALWAYS_GENERATED && !isIdentity;
  return {
    name,
    dataType: formatType(row),
    nullable: row.NULLS === 'Y',
    isPrimaryKey: primaryKey.includes(name),
    defaultValue: row.DEFAULT === null || row.DEFAULT === undefined || isIdentity ? undefined : String(row.DEFAULT).trim(),
    generationClause: isIdentity ? `GENERATED ${row.GENERATED === ALWAYS_GENERATED ? 'ALWAYS' : 'BY DEFAULT'} AS IDENTITY` : isComputed ? String(row.TEXT).trim() : undefined,
    isComputed,
  };
}

// Db2 names are upper case unless they were created quoted, and the catalog returns them as stored.
export async function readDb2Schema(read: Db2RecordReader, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const [tableRows, columnRows, primaryRows, foreignRows, indexRows, viewRows] = await Promise.all(
    [LIST_DB2_TABLES_SQL, LIST_DB2_COLUMNS_SQL, LIST_DB2_PRIMARY_KEYS_SQL, LIST_DB2_FOREIGN_KEYS_SQL, LIST_DB2_INDEXES_SQL, LIST_DB2_VIEW_DEFINITIONS_SQL].map((sql) => read(sql, [namespace])),
  );
  const [columns, primaries, foreigns, indexes] = [columnRows, primaryRows, foreignRows, indexRows].map((rows) => groupRecordsBy(rows, 'TABNAME'));
  const views = new Map(viewRows.map((row) => [String(row.VIEWNAME), row.TEXT === null ? undefined : String(row.TEXT)]));
  const tables = tableRows.map((row): TableDefinition => {
    const name = String(row.NAME);
    const keys = toDb2Keys(primaries.get(name) ?? [], foreigns.get(name) ?? [], indexes.get(name) ?? []);
    return { namespace, name, kind: row.KIND === 'view' ? 'view' : 'table', columns: (columns.get(name) ?? []).map((column) => toColumn(column, keys.primaryKey)), viewDefinition: views.get(name), ...keys };
  });
  return { kind, namespace, tables };
}
