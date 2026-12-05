import { BSON } from 'mongodb';
import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { ParsedDocumentCommand } from '../model/ParsedDocumentCommand';

const KNOWN_OPERATIONS = new Set<string>(['find', 'count']);

// The statement carries the command in Extended JSON; parsing it turns { "$oid": ... } and the like into BSON values.
export function parseDocumentCommand(text: string): ParsedDocumentCommand {
  const parsed = BSON.EJSON.parse(text, { relaxed: true }) as Partial<DocumentCommand>;
  if (typeof parsed !== 'object' || parsed === null || !KNOWN_OPERATIONS.has(String(parsed.op)) || typeof parsed.collection !== 'string') {
    throw new Error(l10n.t('This is not a command MongoDB can run here.'));
  }
  return parsed as ParsedDocumentCommand;
}
