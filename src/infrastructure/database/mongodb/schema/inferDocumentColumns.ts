import type { Document } from 'mongodb';
import { DOCUMENT_ID_FIELD } from '../../../../domain/database/constants/documentIdField';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import { describeBsonType } from './describeBsonType';

const NULL_TYPE = 'null';
const MIXED_TYPE = 'mixed';
// Seen only for the _id of an empty collection, which has no document to sample.
const DEFAULT_ID_TYPE = 'objectId';

interface FieldStats {
  count: number;
  readonly types: Set<string>;
}

function collectFields(documents: readonly Document[]): Map<string, FieldStats> {
  const fields = new Map<string, FieldStats>([[DOCUMENT_ID_FIELD, { count: 0, types: new Set() }]]);
  for (const document of documents) {
    for (const [name, value] of Object.entries(document)) {
      const stats = fields.get(name) ?? { count: 0, types: new Set<string>() };
      stats.count++;
      stats.types.add(describeBsonType(value));
      fields.set(name, stats);
    }
  }
  return fields;
}

function toDataType(types: ReadonlySet<string>): string {
  const valueTypes = [...types].filter((type) => type !== NULL_TYPE);
  if (valueTypes.length === 0) {
    return types.size === 0 ? DEFAULT_ID_TYPE : NULL_TYPE;
  }
  return valueTypes.length === 1 ? valueTypes[0] : MIXED_TYPE;
}

// The top-level fields of a sample of documents, in the order they first appear, with _id first.
export function inferDocumentColumns(documents: readonly Document[]): TableColumn[] {
  return [...collectFields(documents)].map(([name, stats]) => ({
    name,
    dataType: toDataType(stats.types),
    nullable: stats.count < documents.length || stats.types.has(NULL_TYPE),
    isPrimaryKey: name === DOCUMENT_ID_FIELD,
  }));
}
