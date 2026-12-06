import { createPrivateKey, type KeyObject } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { l10n } from '../../../../domain/i18n/translation/l10n';

// A key with a passphrase is opened with the one typed as the access token of the connection.
export function readSnowflakePrivateKey(file: string, passphrase: string | undefined): KeyObject {
  const pem = readFileSync(file, 'utf8');
  try {
    return createPrivateKey({ key: pem, format: 'pem', passphrase: passphrase || undefined });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(l10n.t('The private key could not be opened: {0}. A key with a passphrase needs it in the access token field.', reason));
  }
}
