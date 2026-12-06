import type { ForeignKey } from '../../../../domain/schema/model/ForeignKey';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { TableIndex } from '../../../../domain/schema/model/TableIndex';
import { groupRecordsBy } from '../../catalog/groupRecordsBy';

type Row = Record<string, unknown>;

// The catalog keeps the rule of a reference as a letter.
const RULES: Readonly<Record<string, string>> = { A: 'NO ACTION', C: 'CASCADE', N: 'SET NULL', R: 'RESTRICT' };
const UNIQUE_RULES = new Set(['P', 'U']);

function toForeignKey(name: string, rows: readonly Row[]): ForeignKey {
  const [first] = rows;
  return {
    name,
    columns: rows.map((row) => String(row.FK_COLUMN)),
    referencedNamespace: String(first.REFTABSCHEMA),
    referencedTable: String(first.REFTABNAME),
    referencedColumns: rows.map((row) => String(row.PK_COLUMN)),
    onDelete: RULES[String(first.DELETERULE)],
    onUpdate: RULES[String(first.UPDATERULE)],
  };
}

// The keys and indexes of one table, from the rows of the catalog that name it.
export function toDb2Keys(primaryRows: readonly Row[], foreignRows: readonly Row[], indexRows: readonly Row[]): Pick<TableDefinition, 'primaryKey' | 'foreignKeys' | 'indexes'> {
  const foreignKeys = [...groupRecordsBy(foreignRows, 'CONSTNAME')].map(([name, rows]) => toForeignKey(name, rows));
  const indexes: TableIndex[] = [...groupRecordsBy(indexRows, 'INDNAME')].map(([name, rows]) => ({
    name,
    columns: rows.map((row) => String(row.COLNAME)),
    isUnique: UNIQUE_RULES.has(String(rows[0].UNIQUERULE)),
    isPrimary: rows[0].UNIQUERULE === 'P',
  }));
  return { primaryKey: primaryRows.map((row) => String(row.COLNAME)), foreignKeys, indexes };
}
