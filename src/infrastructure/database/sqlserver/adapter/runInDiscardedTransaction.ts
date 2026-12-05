import type { Connection } from 'tedious';
import { settleTedious } from './settleTedious';

// Reads run inside a transaction that is always rolled back, so a write that slips into one never stays.
export async function runInDiscardedTransaction<T>(connection: Connection, work: () => Promise<T>): Promise<T> {
  await settleTedious((callback) => connection.beginTransaction(callback));
  try {
    return await work();
  } finally {
    await settleTedious((callback) => connection.rollbackTransaction(callback));
  }
}
