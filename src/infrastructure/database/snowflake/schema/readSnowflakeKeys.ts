import type { ForeignKey } from '../../../../domain/schema/model/ForeignKey';
import type { SnowflakeRecordReader } from '../model/SnowflakeRecordReader';

interface SnowflakeKeys {
  readonly primaryKeys: ReadonlyMap<string, readonly string[]>;
  readonly foreignKeys: ReadonlyMap<string, readonly ForeignKey[]>;
}

const bySequence = (left: Record<string, unknown>, right: Record<string, unknown>): number => Number(left.key_sequence) - Number(right.key_sequence);

// The columns of each key, in the order of the key, by the table that holds it.
function groupColumns(rows: readonly Record<string, unknown>[], table: string, key: string): Map<string, Record<string, unknown>[]> {
  const groups = new Map<string, Record<string, unknown>[]>();
  for (const row of [...rows].sort(bySequence)) {
    const id = `${String(row[table])}\u0000${String(row[key])}`;
    groups.set(id, [...(groups.get(id) ?? []), row]);
  }
  return groups;
}

function toForeignKeys(rows: readonly Record<string, unknown>[]): Map<string, ForeignKey[]> {
  const byTable = new Map<string, ForeignKey[]>();
  for (const columns of groupColumns(rows, 'fk_table_name', 'fk_name').values()) {
    const [first] = columns;
    const foreignKey: ForeignKey = {
      name: String(first.fk_name),
      columns: columns.map((row) => String(row.fk_column_name)),
      referencedNamespace: String(first.pk_schema_name),
      referencedTable: String(first.pk_table_name),
      referencedColumns: columns.map((row) => String(row.pk_column_name)),
      onDelete: first.delete_rule === undefined ? undefined : String(first.delete_rule),
      onUpdate: first.update_rule === undefined ? undefined : String(first.update_rule),
    };
    byTable.set(String(first.fk_table_name), [...(byTable.get(String(first.fk_table_name)) ?? []), foreignKey]);
  }
  return byTable;
}

// Snowflake keeps primary and foreign keys without enforcing them; they still say how tables relate, for the diagram
// and the AI. SHOW lists them for a whole schema at once.
export async function readSnowflakeKeys(read: SnowflakeRecordReader, qualifiedSchema: string): Promise<SnowflakeKeys> {
  const [primaryRows, foreignRows] = await Promise.all([read(`SHOW PRIMARY KEYS IN SCHEMA ${qualifiedSchema}`), read(`SHOW IMPORTED KEYS IN SCHEMA ${qualifiedSchema}`)]);
  const primaryKeys = new Map([...groupColumns(primaryRows, 'table_name', 'constraint_name').values()].map((columns) => [String(columns[0].table_name), columns.map((row) => String(row.column_name))]));
  return { primaryKeys, foreignKeys: toForeignKeys(foreignRows) };
}
