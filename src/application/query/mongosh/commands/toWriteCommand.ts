import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { MongoshCall } from '../model/MongoshCall';
import { MongoshArguments } from './MongoshArguments';

export function toWriteCommand(collection: string, call: MongoshCall): DocumentCommand {
  const args = new MongoshArguments(call);
  switch (call.method) {
    case 'insertOne':
      return { op: 'insert', collection, documents: [args.document(0)] };
    case 'insertMany':
      return { op: 'insert', collection, documents: args.documents(0) };
    case 'updateOne':
    case 'updateMany':
      return { op: 'update', collection, filter: args.document(0), update: args.documentOrPipeline(1), multi: call.method === 'updateMany' };
    case 'replaceOne':
      return { op: 'replace', collection, filter: args.document(0), replacement: args.document(1) };
    case 'deleteOne':
    case 'deleteMany':
      return { op: 'delete', collection, filter: args.document(0), multi: call.method === 'deleteMany' };
    case 'createIndex':
      return { op: 'createIndex', collection, keys: args.document(0), options: args.document(1, {}) };
    case 'dropIndex':
      return { op: 'dropIndex', collection, name: args.text(0) };
    case 'drop':
      return { op: 'drop', collection };
    default:
      throw new Error(l10n.t('{0}() is not supported here.', call.method));
  }
}
