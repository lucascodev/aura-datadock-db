export interface SqlServerTableRow {
  readonly table_name: string;
  readonly object_type: string;
  readonly view_definition: string | null;
}

export interface SqlServerColumnRow {
  readonly table_name: string;
  readonly column_name: string;
  readonly type_name: string;
  readonly max_length: number;
  readonly precision: number;
  readonly scale: number;
  readonly is_nullable: boolean;
  readonly column_default: string | null;
  readonly identity_seed: string | null;
  readonly identity_increment: string | null;
  readonly is_computed: boolean;
}

export interface SqlServerForeignKeyRow {
  readonly table_name: string;
  readonly constraint_name: string;
  readonly column_name: string;
  readonly referenced_namespace: string;
  readonly referenced_table: string;
  readonly referenced_column: string;
  readonly delete_action: string;
  readonly update_action: string;
}

export interface SqlServerIndexRow {
  readonly table_name: string;
  readonly index_name: string;
  readonly is_unique: boolean;
  readonly is_primary_key: boolean;
  readonly column_name: string;
}

export interface SqlServerSchemaRows {
  readonly tables: readonly SqlServerTableRow[];
  readonly columns: readonly SqlServerColumnRow[];
  readonly foreignKeys: readonly SqlServerForeignKeyRow[];
  readonly indexes: readonly SqlServerIndexRow[];
}
