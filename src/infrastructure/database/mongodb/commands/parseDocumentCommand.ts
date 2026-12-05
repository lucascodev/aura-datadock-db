import { BSON } from 'mongodb';
import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import { l10n } from '../../../../domain/i18n/translation/l10n';

const KNOWN_OPERATIONS = new Set<string>(['find', 'aggregate', 'count', 'estimatedCount', 'distinct', 'insert', 'update', 'replace', 'delete', 'createIndex', 'dropIndex', 'drop']);

// The statement carries the command in Extended JSON; parsing it turns { "$oid": ... } and the like into BSON values,
// so the values inside are BSON objects even where the type says JSON.
export function parseDocumentCommand(text: string): DocumentCommand {
  const parsed = BSON.EJSON.parse(text, { relaxed: true }) as Partial<DocumentCommand>;
  if (typeof parsed !== 'object' || parsed === null || !KNOWN_OPERATIONS.has(String(parsed.op)) || typeof parsed.collection !== 'string') {
    throw new Error(l10n.t('This is not a command MongoDB can run here.'));
  }
  return parsed as DocumentCommand;
}
