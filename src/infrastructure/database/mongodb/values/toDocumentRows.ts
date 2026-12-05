import type { Document } from 'mongodb';
import { DOCUMENT_ID_FIELD } from '../../../../domain/database/constants/documentIdField';
import { toCellValue } from './toCellValue';

interface DocumentRows {
  readonly columns: readonly string[];
  readonly rows: unknown[][];
}

// Without a list of fields, every field found becomes a column, in the order it first appears, with _id first.
function collectColumns(documents: readonly Document[]): string[] {
  const columns = new Set<string>();
  for (const document of documents) {
    Object.keys(document).forEach((key) => columns.add(key));
  }
  return [...columns].sort((a, b) => Number(b === DOCUMENT_ID_FIELD) - Number(a === DOCUMENT_ID_FIELD));
}

export function toDocumentRows(documents: readonly Document[], fields?: readonly string[]): DocumentRows {
  const columns = fields ?? collectColumns(documents);
  return { columns, rows: documents.map((document) => columns.map((column) => toCellValue(document[column]))) };
}
