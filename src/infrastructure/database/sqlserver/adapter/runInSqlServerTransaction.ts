import type { Connection } from 'tedious';
import { settleTedious } from './settleTedious';

export async function runInSqlServerTransaction<T>(connection: Connection, work: () => Promise<T>): Promise<T> {
  await settleTedious((callback) => connection.beginTransaction(callback));
  try {
    const result = await work();
    await settleTedious((callback) => connection.commitTransaction(callback));
    return result;
  } catch (error) {
    await settleTedious((callback) => connection.rollbackTransaction(callback)).catch(() => undefined);
    throw error;
  }
}
