import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { TableIndex } from '../../../../domain/schema/model/TableIndex';
import type { ForeignKey } from '../../../../domain/schema/model/ForeignKey';
import type { SqliteRecordReader } from '../model/SqliteRecordReader';
import type { DriverId } from '../../../../domain/driver/model/DriverId';

// Hidden columns 2 and 3 of pragma_table_xinfo are generated: virtual and stored.
const GENERATED_HIDDEN = new Set([2, 3]);

async function readColumns(read: SqliteRecordReader, namespace: string, table: string): Promise<{ columns: TableColumn[]; primaryKey: string[] }> {
  const rows = await read('SELECT name, type, "notnull" AS not_null, dflt_value, pk, hidden FROM pragma_table_xinfo(?1, ?2) ORDER BY cid', [table, namespace]);
  const columns = rows.map((row) => ({
    name: String(row.name),
    dataType: String(row.type ?? ''),
    nullable: Number(row.not_null) === 0 && Number(row.pk) === 0,
    isPrimaryKey: Number(row.pk) > 0,
    defaultValue: row.dflt_value === null ? undefined : String(row.dflt_value),
    isComputed: GENERATED_HIDDEN.has(Number(row.hidden)),
  }));
  const primaryKey = rows.filter((row) => Number(row.pk) > 0).sort((a, b) => Number(a.pk) - Number(b.pk)).map((row) => String(row.name));
  return { columns, primaryKey };
}

async function readForeignKeys(read: SqliteRecordReader, namespace: string, table: string): Promise<ForeignKey[]> {
  const rows = await read('SELECT id, seq, "table" AS referenced_table, "from" AS from_column, "to" AS to_column, on_update, on_delete FROM pragma_foreign_key_list(?1, ?2) ORDER BY id, seq', [table, namespace]);
  const byId = new Map<number, typeof rows>();
  rows.forEach((row) => byId.set(Number(row.id), [...(byId.get(Number(row.id)) ?? []), row]));
  return [...byId.entries()].map(([id, parts]) => ({
    name: `${table}_fk_${id}`,
    columns: parts.map((part) => String(part.from_column)),
    referencedNamespace: namespace,
    referencedTable: String(parts[0].referenced_table),
    referencedColumns: parts.map((part) => String(part.to_column ?? '')),
    onDelete: String(parts[0].on_delete),
    onUpdate: String(parts[0].on_update),
  }));
}

async function readIndexes(read: SqliteRecordReader, namespace: string, table: string): Promise<TableIndex[]> {
  const indexes = await read('SELECT name, "unique" AS is_unique, origin FROM pragma_index_list(?1, ?2) ORDER BY name', [table, namespace]);
  return Promise.all(indexes.map(async (index) => {
    const columns = await read('SELECT name FROM pragma_index_info(?1, ?2) ORDER BY seqno', [String(index.name), namespace]);
    return { name: String(index.name), columns: columns.map((column) => String(column.name ?? '')), isUnique: Number(index.is_unique) === 1, isPrimary: index.origin === 'pk' };
  }));
}

async function readTable(read: SqliteRecordReader, namespace: string, entry: Record<string, unknown>): Promise<TableDefinition> {
  const name = String(entry.name);
  const isView = entry.type === 'view';
  const { columns, primaryKey } = await readColumns(read, namespace, name);
  return {
    namespace,
    name,
    kind: isView ? 'view' : 'table',
    columns,
    primaryKey,
    foreignKeys: isView ? [] : await readForeignKeys(read, namespace, name),
    indexes: isView ? [] : await readIndexes(read, namespace, name),
    ...(isView && typeof entry.sql === 'string' ? { viewDefinition: entry.sql } : {}),
  };
}

export async function readSqliteSchema(read: SqliteRecordReader, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const quoted = `"${namespace.replace(/"/g, '""')}"`;
  const entries = await read(`SELECT name, type, sql FROM ${quoted}.sqlite_schema WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY name`, []);
  return { kind, namespace, tables: await Promise.all(entries.map((entry) => readTable(read, namespace, entry))) };
}
