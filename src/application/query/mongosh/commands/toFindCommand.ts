import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { MongoshCall } from '../model/MongoshCall';
import { MongoshArguments } from './MongoshArguments';

type FindCommand = Extract<DocumentCommand, { op: 'find' }>;

// Calls that only change how the shell prints results, so they change nothing in the command.
const PASSTHROUGH_CALLS = new Set(['toArray', 'pretty']);

function applyChained(command: FindCommand, call: MongoshCall): FindCommand | DocumentCommand {
  const args = new MongoshArguments(call);
  switch (call.method) {
    case 'sort':
      return { ...command, sort: args.document(0) };
    case 'limit':
      return { ...command, limit: args.count(0) };
    case 'skip':
      return { ...command, skip: args.count(0) };
    case 'project':
    case 'projection':
      return { ...command, projection: args.document(0) };
    case 'count':
      return { op: 'count', collection: command.collection, filter: command.filter };
    default:
      if (PASSTHROUGH_CALLS.has(call.method)) {
        return command;
      }
      throw new Error(l10n.t('.{0}() cannot follow find(). Use sort, limit, skip, project or count.', call.method));
  }
}

// find() and findOne(), with the calls chained after them.
export function toFindCommand(collection: string, call: MongoshCall, chain: readonly MongoshCall[]): DocumentCommand {
  const args = new MongoshArguments(call);
  const projection = call.args[1] === undefined ? undefined : args.document(1);
  const first: FindCommand = { op: 'find', collection, filter: args.document(0, {}), projection, limit: call.method === 'findOne' ? 1 : undefined };
  return chain.reduce<DocumentCommand>((command, chained) => {
    if (command.op !== 'find') {
      throw new Error(l10n.t('.{0}() cannot follow count().', chained.method));
    }
    return applyChained(command, chained);
  }, first);
}
