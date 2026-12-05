import type { CollectionInfo, Db } from 'mongodb';

const SYSTEM_COLLECTION_PREFIX = 'system.';

export async function listUserCollections(db: Db): Promise<CollectionInfo[]> {
  const collections = await db.listCollections({}, { nameOnly: false }).toArray();
  return collections.filter((collection) => !collection.name.startsWith(SYSTEM_COLLECTION_PREFIX)).sort((a, b) => a.name.localeCompare(b.name));
}
