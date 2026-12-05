import type { QueryHistoryEntry } from '../../../../../application/query/model/QueryHistoryEntry';
import type { DataDockContext } from '../../model/DataDockContext';
import { openBoundDocument } from '../editor/openBoundDocument';

export async function openHistoryEntry(context: DataDockContext, entry: QueryHistoryEntry): Promise<void> {
  await openBoundDocument(context, { key: entry.connectionKey, kind: entry.kind }, `${entry.sql}\n`);
}
