import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { MongoshLexer } from '../lexing/MongoshLexer';
import { MongoshParser } from '../parsing/MongoshParser';
import { toCollectionCommand } from './toCollectionCommand';
import { toFindCommand } from './toFindCommand';

const FIND_METHODS = new Set(['find', 'findOne']);

// One mongosh statement, such as db.orders.find({ status: 'paid' }).limit(10), as a document command.
export function parseMongoshStatement(text: string): DocumentCommand {
  const { collection, call, chain } = new MongoshParser(new MongoshLexer(text).tokenize(), text.length).parseStatement();
  if (FIND_METHODS.has(call.method)) {
    return toFindCommand(collection, call, chain);
  }
  if (chain.some((chained) => chained.method !== 'toArray')) {
    throw new Error(l10n.t('Only find() takes chained calls such as sort or limit.'));
  }
  return toCollectionCommand(collection, call);
}
