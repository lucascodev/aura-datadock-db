import type { DocumentCommand } from '../../../domain/database/model/DocumentCommand';

// How the command reads in mongosh, for the preview, the history and "Open in editor".
export function renderDocumentCommand(command: DocumentCommand): string {
  const collection = `db.getCollection(${JSON.stringify(command.collection)})`;
  if (command.op === 'count') {
    return `${collection}.countDocuments(${JSON.stringify(command.filter)})`;
  }
  const sort = command.sort ? `.sort(${JSON.stringify(command.sort)})` : '';
  const skip = command.skip ? `.skip(${command.skip})` : '';
  const limit = command.limit === undefined ? '' : `.limit(${command.limit})`;
  return `${collection}.find(${JSON.stringify(command.filter)})${sort}${skip}${limit}`;
}
