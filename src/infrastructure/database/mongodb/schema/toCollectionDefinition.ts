import { BSON, type Document } from 'mongodb';
import { DOCUMENT_ID_FIELD } from '../../../../domain/database/constants/documentIdField';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { TableIndex } from '../../../../domain/schema/model/TableIndex';
import { inferDocumentColumns } from './inferDocumentColumns';

const ID_INDEX = '_id_';

interface CollectionDescription {
  readonly name: string;
  readonly type?: string;
  readonly options?: Document;
}

function toIndex(index: Document): TableIndex {
  const name = String(index.name);
  return {
    name,
    columns: Object.keys((index.key as Document | undefined) ?? {}),
    isUnique: index.unique === true || name === ID_INDEX,
    isPrimary: name === ID_INDEX,
  };
}

// A collection seen as a table: inferred columns, _id as the key, its indexes, and no foreign keys.
export function toCollectionDefinition(namespace: string, collection: CollectionDescription, sample: readonly Document[], indexes: readonly Document[]): TableDefinition {
  const isView = collection.type === 'view';
  return {
    namespace,
    name: collection.name,
    kind: isView ? 'view' : 'table',
    columns: inferDocumentColumns(sample),
    primaryKey: isView ? [] : [DOCUMENT_ID_FIELD],
    foreignKeys: [],
    indexes: indexes.map(toIndex),
    viewDefinition: isView ? BSON.EJSON.stringify(collection.options?.pipeline ?? [], undefined, 2, { relaxed: true }) : undefined,
  };
}
