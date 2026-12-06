import type { ResultSet } from 'hdb';
import type { HanaOutcome } from '../model/HanaOutcome';
import { resolveHanaValue } from '../values/resolveHanaValue';
import { toHanaTypeName } from '../values/toHanaTypeName';

function closeResultSet(resultSet: ResultSet): Promise<void> {
  return resultSet.closed ? Promise.resolve() : new Promise((resolve, reject) => resultSet.close((error) => (error ? reject(error) : resolve())));
}

// Rows are read as a stream until one more than the limit shows the result goes on; the result set is then closed,
// so the server stops sending it.
export async function readResultSet(resultSet: ResultSet, maxRows: number): Promise<HanaOutcome> {
  const { metadata } = resultSet;
  const rows: unknown[][] = [];
  try {
    for await (const batch of resultSet.createArrayStream()) {
      for (const row of batch) {
        rows.push(await Promise.all(metadata.map((column, index) => resolveHanaValue(column, row[index]))));
      }
      if (rows.length > maxRows) {
        break;
      }
    }
  } finally {
    await closeResultSet(resultSet);
  }
  return { columns: metadata.map((column) => column.columnDisplayName), columnTypes: metadata.map(toHanaTypeName), rows: rows.slice(0, maxRows), truncated: rows.length > maxRows };
}
