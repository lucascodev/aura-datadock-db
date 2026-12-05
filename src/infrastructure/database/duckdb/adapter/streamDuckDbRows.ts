import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { DuckDbConnection, DuckDbValueConverter } from '../model/DuckDbModule';
import { runGuarded } from './runGuarded';

// Reads one chunk at a time, so an export never holds the whole result; a query without rows still gives its columns.
export async function* streamDuckDbRows(connection: DuckDbConnection, converter: DuckDbValueConverter, statement: ParameterizedStatement): AsyncIterable<RowBatch> {
  const result = await runGuarded(statement.sql, () => connection.stream(statement.sql, [...statement.params]));
  const columns = result.columnNames();
  let hasRows = false;
  try {
    for (let chunk = await result.fetchChunk(); chunk && chunk.rowCount > 0; chunk = await result.fetchChunk()) {
      hasRows = true;
      yield { columns, rows: chunk.convertRows(converter) };
    }
  } finally {
    // A connection runs nothing else while a streamed result is open.
    result.closeSync();
  }
  if (!hasRows) {
    yield { columns, rows: [] };
  }
}
