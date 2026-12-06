import type { Db2Outcome } from '../model/Db2Outcome';
import type { IbmDbResult } from '../model/IbmDbModule';
import { toDb2TypeName } from '../values/toDb2TypeName';
import { FETCH_AS_ARRAYS } from '../constants/fetchAsArrays';

const BATCH_SIZE = 500;

// Rows are fetched in batches until one more than the limit shows the result goes on; the cursor is then closed.
export async function readDb2Rows(result: IbmDbResult, maxRows: number): Promise<Db2Outcome> {
  const metadata = result.getColumnMetadataSync() ?? [];
  const rows: unknown[][] = [];
  try {
    while (metadata.length > 0 && rows.length <= maxRows) {
      const batch = await result.fetchN(Math.min(BATCH_SIZE, maxRows + 1 - rows.length), FETCH_AS_ARRAYS);
      if (batch.length === 0) {
        break;
      }
      rows.push(...batch);
    }
  } finally {
    result.closeSync();
  }
  return { columns: metadata.map((column) => column.SQL_DESC_NAME), columnTypes: metadata.map(toDb2TypeName), rows: rows.slice(0, maxRows), truncated: rows.length > maxRows };
}
