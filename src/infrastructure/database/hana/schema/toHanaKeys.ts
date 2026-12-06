import type { ForeignKey } from '../../../../domain/schema/model/ForeignKey';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { TableIndex } from '../../../../domain/schema/model/TableIndex';
import { groupRecordsBy } from '../../catalog/groupRecordsBy';

type Row = Record<string, unknown>;

const UNIQUE_CONSTRAINTS = new Set(['PRIMARY KEY', 'UNIQUE', 'NOT NULL UNIQUE']);

function toForeignKey(name: string, rows: readonly Row[]): ForeignKey {
  const [first] = rows;
  return {
    name,
    columns: rows.map((row) => String(row.COLUMN_NAME)),
    referencedNamespace: String(first.REFERENCED_SCHEMA_NAME),
    referencedTable: String(first.REFERENCED_TABLE_NAME),
    referencedColumns: rows.map((row) => String(row.REFERENCED_COLUMN_NAME)),
    onDelete: first.DELETE_RULE === null ? undefined : String(first.DELETE_RULE),
    onUpdate: first.UPDATE_RULE === null ? undefined : String(first.UPDATE_RULE),
  };
}

// The keys and indexes of one table, from the rows of the catalog that name it.
export function toHanaKeys(primaryRows: readonly Row[], foreignRows: readonly Row[], indexRows: readonly Row[]): Pick<TableDefinition, 'primaryKey' | 'foreignKeys' | 'indexes'> {
  const foreignKeys = [...groupRecordsBy(foreignRows, 'CONSTRAINT_NAME')].map(([name, rows]) => toForeignKey(name, rows));
  const indexes: TableIndex[] = [...groupRecordsBy(indexRows, 'INDEX_NAME')].map(([name, rows]) => ({
    name,
    columns: rows.map((row) => String(row.COLUMN_NAME)),
    isUnique: UNIQUE_CONSTRAINTS.has(String(rows[0].CONSTRAINT)),
    isPrimary: rows[0].CONSTRAINT === 'PRIMARY KEY',
  }));
  return { primaryKey: primaryRows.map((row) => String(row.COLUMN_NAME)), foreignKeys, indexes };
}
