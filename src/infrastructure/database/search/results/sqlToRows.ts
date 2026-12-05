import type { SearchRows } from '../model/SearchRows';
import { toCellValue } from './toCellValue';

interface SqlColumn {
  readonly name: string;
  readonly type?: string;
}

interface SqlReply {
  readonly columns?: readonly SqlColumn[];
  readonly rows?: readonly unknown[][];
  readonly schema?: readonly SqlColumn[];
  readonly datarows?: readonly unknown[][];
  readonly cursor?: string;
}

// Elasticsearch answers SQL with columns and rows, OpenSearch with schema and datarows; pages after the first
// bring only the rows and the next cursor.
export function sqlToRows(body: unknown): SearchRows | undefined {
  const reply = body as SqlReply;
  const rows = reply.rows ?? reply.datarows;
  if (!Array.isArray(rows)) {
    return undefined;
  }
  const columns = reply.columns ?? reply.schema ?? [];
  return {
    columns: columns.map((column) => column.name),
    columnTypes: columns.map((column) => column.type),
    rows: rows.map((row) => row.map(toCellValue)),
    cursor: reply.cursor || undefined,
  };
}
