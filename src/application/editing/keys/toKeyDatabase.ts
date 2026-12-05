import { KEY_DATABASE_PREFIX } from '../../../domain/database/constants/keyDatabasePrefix';
import { l10n } from '../../../domain/i18n/translation/l10n';

const DATABASE_NAME = new RegExp(`^${KEY_DATABASE_PREFIX}(\\d+)$`);

// The namespace db3 is database 3 of the server.
export function toKeyDatabase(namespace: string): number {
  const match = DATABASE_NAME.exec(namespace);
  if (!match) {
    throw new Error(l10n.t('{0} is not a database of the server, such as db0.', namespace));
  }
  return Number(match[1]);
}
