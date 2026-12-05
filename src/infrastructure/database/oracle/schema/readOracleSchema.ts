import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { ForeignKey } from '../../../../domain/schema/model/ForeignKey';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { TableIndex } from '../../../../domain/schema/model/TableIndex';
import { LIST_ORACLE_COLUMNS_SQL, LIST_ORACLE_CONSTRAINTS_SQL, LIST_ORACLE_INDEXES_SQL, LIST_ORACLE_TABLES_SQL } from '../constants/oracleCatalogQueries';
import type { OracleRecordReader } from '../model/OracleRecordReader';

type Row = Record<string, unknown>;

function groupBy(rows: readonly Row[], key: string): Map<string, Row[]> {
  const groups = new Map<string, Row[]>();
  rows.forEach((row) => groups.set(String(row[key]), [...(groups.get(String(row[key])) ?? []), row]));
  return groups;
}

// The type as it is written in DDL: VARCHAR2(100 CHAR), NUMBER(10,2), RAW(16).
function formatType(row: Row): string {
  const type = String(row.DATA_TYPE);
  if (type === 'NUMBER' && row.DATA_PRECISION !== null) {
    return Number(row.DATA_SCALE) > 0 ? `NUMBER(${row.DATA_PRECISION},${row.DATA_SCALE})` : `NUMBER(${row.DATA_PRECISION})`;
  }
  if (['VARCHAR2', 'NVARCHAR2', 'CHAR', 'NCHAR'].includes(type)) {
    return row.CHAR_USED === 'C' && !type.startsWith('N') ? `${type}(${row.CHAR_LENGTH} CHAR)` : `${type}(${row.CHAR_LENGTH})`;
  }
  return type === 'RAW' ? `RAW(${row.DATA_LENGTH})` : type;
}

function toColumn(row: Row, primaryKey: readonly string[]): TableColumn {
  const name = String(row.COLUMN_NAME);
  const fallback = typeof row.DATA_DEFAULT === 'string' ? row.DATA_DEFAULT.trim() : '';
  const isIdentity = row.IDENTITY_COLUMN === 'YES';
  return {
    name,
    dataType: formatType(row),
    nullable: row.NULLABLE === 'Y',
    isPrimaryKey: primaryKey.includes(name),
    defaultValue: fallback && !isIdentity && row.VIRTUAL_COLUMN !== 'YES' ? fallback : undefined,
    generationClause: isIdentity ? 'GENERATED AS IDENTITY' : row.VIRTUAL_COLUMN === 'YES' ? `GENERATED ALWAYS AS (${fallback})` : undefined,
    isComputed: row.VIRTUAL_COLUMN === 'YES',
  };
}

function toKeys(constraints: readonly Row[], indexes: readonly Row[]): Pick<TableDefinition, 'primaryKey' | 'foreignKeys' | 'indexes'> {
  const byName = groupBy(constraints, 'CONSTRAINT_NAME');
  const primary = [...byName.values()].find((rows) => rows[0].CONSTRAINT_TYPE === 'P') ?? [];
  const foreignKeys: ForeignKey[] = [...byName.entries()]
    .filter(([, rows]) => rows[0].CONSTRAINT_TYPE === 'R')
    .map(([name, rows]) => ({ name, columns: rows.map((row) => String(row.COLUMN_NAME)), referencedNamespace: String(rows[0].REFERENCED_OWNER), referencedTable: String(rows[0].REFERENCED_TABLE), referencedColumns: rows.map((row) => String(row.REFERENCED_COLUMN)), onDelete: String(rows[0].DELETE_RULE) }));
  const primaryName = primary[0]?.CONSTRAINT_NAME;
  const tableIndexes: TableIndex[] = [...groupBy(indexes, 'INDEX_NAME').entries()].map(([name, rows]) => ({ name, columns: rows.map((row) => String(row.COLUMN_NAME)), isUnique: rows[0].UNIQUENESS === 'UNIQUE', isPrimary: name === primaryName }));
  return { primaryKey: primary.map((row) => String(row.COLUMN_NAME)), foreignKeys, indexes: tableIndexes };
}

// Oracle names are upper case unless they were created quoted, and the catalog returns them as stored.
export async function readOracleSchema(read: OracleRecordReader, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const binds = { owner: namespace };
  const [tableRows, columnRows, constraintRows, indexRows] = await Promise.all([
    read(LIST_ORACLE_TABLES_SQL, binds),
    read(LIST_ORACLE_COLUMNS_SQL, binds),
    read(LIST_ORACLE_CONSTRAINTS_SQL, binds),
    read(LIST_ORACLE_INDEXES_SQL, binds),
  ]);
  const columns = groupBy(columnRows, 'TABLE_NAME');
  const constraints = groupBy(constraintRows, 'TABLE_NAME');
  const indexes = groupBy(indexRows, 'TABLE_NAME');
  const tables = tableRows.map((row): TableDefinition => {
    const name = String(row.NAME);
    const keys = toKeys(constraints.get(name) ?? [], indexes.get(name) ?? []);
    return { namespace, name, kind: row.KIND === 'view' ? 'view' : 'table', columns: (columns.get(name) ?? []).map((column) => toColumn(column, keys.primaryKey)), ...keys };
  });
  return { kind, namespace, tables };
}
