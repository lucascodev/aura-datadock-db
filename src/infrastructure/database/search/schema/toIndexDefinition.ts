import { DOCUMENT_ID_FIELD } from '../../../../domain/database/constants/documentIdField';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { TableKind } from '../../../../domain/schema/model/TableRef';

interface MappedField {
  readonly type?: string;
  readonly properties?: Record<string, MappedField>;
  readonly fields?: Record<string, MappedField>;
}

// A field with properties and no type is an object.
const OBJECT_TYPE = 'object';
const TEXT_TYPE = 'text';
const KEYWORD_TYPE = 'keyword';

function toColumn(name: string, field: MappedField): TableColumn {
  const keyword = field.type === TEXT_TYPE ? Object.entries(field.fields ?? {}).find(([, subfield]) => subfield.type === KEYWORD_TYPE) : undefined;
  return { name, dataType: field.type ?? OBJECT_TYPE, nullable: true, isPrimaryKey: false, exactField: keyword ? `${name}.${keyword[0]}` : undefined };
}

// The _id comes first and is the key; each top-level field of the mapping is a column, with objects shown whole.
export function toIndexDefinition(namespace: string, name: string, kind: TableKind, properties: Record<string, MappedField>): TableDefinition {
  const idColumn: TableColumn = { name: DOCUMENT_ID_FIELD, dataType: KEYWORD_TYPE, nullable: false, isPrimaryKey: true };
  return {
    namespace,
    name,
    kind,
    columns: [idColumn, ...Object.entries(properties).map(([field, mapped]) => toColumn(field, mapped))],
    primaryKey: [DOCUMENT_ID_FIELD],
    foreignKeys: [],
    indexes: [],
  };
}
