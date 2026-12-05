import type { Db } from 'mongodb';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import { listUserCollections } from './listUserCollections';
import { toCollectionDefinition } from './toCollectionDefinition';

// Enough documents to see the usual fields of a collection, without reading it all.
const SAMPLE_SIZE = 100;

export async function readCollectionDefinitions(db: Db, namespace: string): Promise<TableDefinition[]> {
  const collections = await listUserCollections(db);
  return Promise.all(
    collections.map(async (collection) => {
      const sample = await db.collection(collection.name).aggregate([{ $sample: { size: SAMPLE_SIZE } }]).toArray();
      // Views have no indexes of their own.
      const indexes = collection.type === 'view' ? [] : await db.collection(collection.name).listIndexes().toArray();
      return toCollectionDefinition(namespace, collection, sample, indexes);
    }),
  );
}
