import type { ClientSession, Collection, Document } from 'mongodb';
import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import type { DocumentOutcome } from '../model/DocumentOutcome';

type WriteCommand = Extract<DocumentCommand, { op: 'insert' | 'update' | 'replace' | 'delete' | 'createIndex' | 'dropIndex' | 'drop' }>;

const INDEX_COLUMN = 'index';

function affected(count: number): DocumentOutcome {
  return { columns: [], rows: [], affectedRows: count, truncated: false };
}

// Updates report the documents the filter found, like SQL databases report matched rows, so a change that sets a
// value already there still counts as the row being found.
export async function runWriteCommand(collection: Collection, command: WriteCommand, session?: ClientSession): Promise<DocumentOutcome> {
  const options = { session };
  switch (command.op) {
    case 'insert':
      return affected((await collection.insertMany(command.documents as Document[], options)).insertedCount);
    case 'update': {
      const update = command.update as Document | Document[];
      const result = command.multi ? await collection.updateMany(command.filter as Document, update, options) : await collection.updateOne(command.filter as Document, update, options);
      return affected(result.matchedCount);
    }
    case 'replace':
      return affected((await collection.replaceOne(command.filter as Document, command.replacement as Document, options)).matchedCount);
    case 'delete': {
      const result = command.multi ? await collection.deleteMany(command.filter as Document, options) : await collection.deleteOne(command.filter as Document, options);
      return affected(result.deletedCount);
    }
    case 'createIndex':
      return { columns: [INDEX_COLUMN], rows: [[await collection.createIndex(command.keys as Document, { ...(command.options as Document), session })]], truncated: false };
    case 'dropIndex':
      await collection.dropIndex(command.name, options);
      return affected(0);
    case 'drop':
      await collection.drop(options);
      return affected(0);
  }
}
