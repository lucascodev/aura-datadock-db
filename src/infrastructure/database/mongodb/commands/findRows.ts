import type { Collection } from 'mongodb';
import type { ParsedDocumentCommand } from '../model/ParsedDocumentCommand';
import { toCellValue } from '../values/toCellValue';

type FindCommand = Extract<ParsedDocumentCommand, { op: 'find' }>;

// One row per document, with the fields the command asks for as columns, in that order.
export async function findRows(collection: Collection, command: FindCommand, signal: AbortSignal): Promise<unknown[][]> {
  const documents = await collection.find(command.filter, { sort: command.sort, skip: command.skip, limit: command.limit, signal }).toArray();
  return documents.map((document) => command.columns.map((column) => toCellValue(document[column])));
}
