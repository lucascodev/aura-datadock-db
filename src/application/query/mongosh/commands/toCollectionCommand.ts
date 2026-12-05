import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import type { MongoshCall } from '../model/MongoshCall';
import { MongoshArguments } from './MongoshArguments';
import { toWriteCommand } from './toWriteCommand';

// Every collection method besides find, which takes chained calls of its own.
export function toCollectionCommand(collection: string, call: MongoshCall): DocumentCommand {
  const args = new MongoshArguments(call);
  switch (call.method) {
    case 'aggregate':
      return { op: 'aggregate', collection, pipeline: args.documents(0) };
    case 'countDocuments':
      return { op: 'count', collection, filter: args.document(0, {}) };
    case 'estimatedDocumentCount':
      return { op: 'estimatedCount', collection };
    case 'distinct':
      return { op: 'distinct', collection, field: args.text(0), filter: args.document(1, {}) };
    default:
      return toWriteCommand(collection, call);
  }
}
