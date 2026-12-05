import type { DocumentCommand } from '../../../domain/database/model/DocumentCommand';

type FindCommand = Extract<DocumentCommand, { op: 'find' }>;

function json(value: unknown): string {
  return JSON.stringify(value);
}

function renderFind(command: FindCommand): string {
  const projection = command.projection ? `, ${json(command.projection)}` : '';
  const sort = command.sort ? `.sort(${json(command.sort)})` : '';
  const skip = command.skip ? `.skip(${command.skip})` : '';
  const limit = command.limit === undefined ? '' : `.limit(${command.limit})`;
  return `.find(${json(command.filter)}${projection})${sort}${skip}${limit}`;
}

function renderCall(command: DocumentCommand): string {
  switch (command.op) {
    case 'find':
      return renderFind(command);
    case 'aggregate':
      return `.aggregate(${json(command.pipeline)})`;
    case 'count':
      return `.countDocuments(${json(command.filter)})`;
    case 'estimatedCount':
      return '.estimatedDocumentCount()';
    case 'distinct':
      return `.distinct(${json(command.field)}, ${json(command.filter)})`;
    case 'insert':
      return command.documents.length === 1 ? `.insertOne(${json(command.documents[0])})` : `.insertMany(${json(command.documents)})`;
    case 'update':
      return `.${command.multi ? 'updateMany' : 'updateOne'}(${json(command.filter)}, ${json(command.update)})`;
    case 'replace':
      return `.replaceOne(${json(command.filter)}, ${json(command.replacement)})`;
    case 'delete':
      return `.${command.multi ? 'deleteMany' : 'deleteOne'}(${json(command.filter)})`;
    case 'createIndex':
      return `.createIndex(${json(command.keys)}, ${json(command.options)})`;
    case 'dropIndex':
      return `.dropIndex(${json(command.name)})`;
    case 'drop':
      return '.drop()';
  }
}

// How the command reads in mongosh, for the preview, the history and "Open in editor".
export function renderDocumentCommand(command: DocumentCommand): string {
  return `db.getCollection(${json(command.collection)})${renderCall(command)}`;
}
