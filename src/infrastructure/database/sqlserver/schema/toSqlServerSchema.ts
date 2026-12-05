import type { ForeignKey } from '../../../../domain/schema/model/ForeignKey';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { TableIndex } from '../../../../domain/schema/model/TableIndex';
import type { SqlServerColumnRow, SqlServerForeignKeyRow, SqlServerIndexRow, SqlServerSchemaRows } from '../model/sqlserverSchemaRows';
import { formatSqlServerType } from './formatSqlServerType';

const VIEW_OBJECT_TYPE = 'V';
// OBJECT_DEFINITION returns the whole CREATE VIEW statement; the model keeps only the query.
const VIEW_HEADER = /^\s*CREATE\s+(?:OR\s+ALTER\s+)?VIEW\s[\s\S]*?\bAS\b\s*/i;

export function toSqlServerSchema(namespace: string, rows: SqlServerSchemaRows): NamespaceSchema {
  const tables = rows.tables.map((table): TableDefinition => {
    const indexes = groupIndexes(rows.indexes.filter((index) => index.table_name === table.table_name));
    const primaryKey = indexes.find((index) => index.isPrimary)?.columns ?? [];
    return {
      namespace,
      name: table.table_name,
      kind: table.object_type === VIEW_OBJECT_TYPE ? 'view' : 'table',
      columns: rows.columns.filter((column) => column.table_name === table.table_name).map((column) => toColumn(column, primaryKey)),
      primaryKey,
      foreignKeys: groupForeignKeys(rows.foreignKeys.filter((foreignKey) => foreignKey.table_name === table.table_name)),
      indexes,
      viewDefinition: table.view_definition?.replace(VIEW_HEADER, '') ?? undefined,
    };
  });
  return { kind: 'sqlserver', namespace, tables };
}

function toColumn(column: SqlServerColumnRow, primaryKey: readonly string[]): TableColumn {
  const isIdentity = column.identity_seed !== null;
  return {
    name: column.column_name,
    dataType: formatSqlServerType(column),
    nullable: column.is_nullable,
    isPrimaryKey: primaryKey.includes(column.column_name),
    defaultValue: column.column_default ?? undefined,
    generationClause: isIdentity ? `IDENTITY(${column.identity_seed}, ${column.identity_increment})` : undefined,
    isComputed: column.is_computed,
  };
}

function groupForeignKeys(rows: readonly SqlServerForeignKeyRow[]): ForeignKey[] {
  const names = [...new Set(rows.map((row) => row.constraint_name))];
  return names.map((name) => {
    const parts = rows.filter((row) => row.constraint_name === name);
    return {
      name,
      columns: parts.map((part) => part.column_name),
      referencedNamespace: parts[0].referenced_namespace,
      referencedTable: parts[0].referenced_table,
      referencedColumns: parts.map((part) => part.referenced_column),
      onDelete: parts[0].delete_action.replace('_', ' '),
      onUpdate: parts[0].update_action.replace('_', ' '),
    };
  });
}

function groupIndexes(rows: readonly SqlServerIndexRow[]): TableIndex[] {
  const names = [...new Set(rows.map((row) => row.index_name))];
  return names.map((name) => {
    const parts = rows.filter((row) => row.index_name === name);
    return { name, columns: parts.map((part) => part.column_name), isUnique: parts[0].is_unique, isPrimary: parts[0].is_primary_key };
  });
}
