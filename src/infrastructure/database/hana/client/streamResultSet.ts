import type { ResultSet } from 'hdb';
import type { HanaRowBatch } from '../model/HanaRowBatch';
import { resolveHanaValue } from '../values/resolveHanaValue';

// Rows in batches of the size asked for, for exports that read a whole table without holding it in memory.
export async function* streamResultSet(resultSet: ResultSet, batchSize: number): AsyncGenerator<HanaRowBatch> {
  const { metadata } = resultSet;
  const columns = metadata.map((column) => column.columnDisplayName);
  let pending: unknown[][] = [];
  for await (const batch of resultSet.createArrayStream()) {
    for (const row of batch) {
      pending.push(await Promise.all(metadata.map((column, index) => resolveHanaValue(column, row[index]))));
      if (pending.length >= batchSize) {
        yield { columns, rows: pending };
        pending = [];
      }
    }
  }
  if (pending.length > 0) {
    yield { columns, rows: pending };
  }
}
