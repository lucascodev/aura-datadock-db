import { DOCUMENT_ID_FIELD } from '../../../domain/database/constants/documentIdField';
import type { JsonValue } from '../../../domain/database/model/JsonValue';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { CellValues, RowChange } from '../model/RowChange';
import { toDocumentStatement } from './toDocumentStatement';
import { toDocumentValue } from './toDocumentValue';

// Every change touches exactly one document, found by _id; finding none means someone else changed it first.
const SINGLE_DOCUMENT = 1;

function toFields(table: TableDefinition, values: CellValues): { readonly [key: string]: JsonValue } {
  const typeOf = (name: string): string => table.columns.find((column) => column.name === name)?.dataType ?? 'string';
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value === null ? null : toDocumentValue(value, typeOf(name))]));
}

function idFilter(table: TableDefinition, key: CellValues): { readonly [key: string]: JsonValue } {
  return toFields(table, { [DOCUMENT_ID_FIELD]: key[DOCUMENT_ID_FIELD] ?? null });
}

export function buildDocumentChange(table: TableDefinition, change: RowChange): ParameterizedStatement {
  const collection = table.name;
  switch (change.type) {
    case 'insert': {
      // An empty _id is left out, so MongoDB generates one.
      const { [DOCUMENT_ID_FIELD]: id, ...values } = change.values;
      const document = toFields(table, id ? { [DOCUMENT_ID_FIELD]: id, ...values } : values);
      return toDocumentStatement({ op: 'insert', collection, documents: [document] }, SINGLE_DOCUMENT);
    }
    case 'update':
      return toDocumentStatement({ op: 'update', collection, filter: idFilter(table, change.key), update: { $set: toFields(table, change.values) }, multi: false }, SINGLE_DOCUMENT);
    case 'delete':
      return toDocumentStatement({ op: 'delete', collection, filter: idFilter(table, change.key), multi: false }, SINGLE_DOCUMENT);
  }
}
