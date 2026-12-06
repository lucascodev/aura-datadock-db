import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { SnowflakeCredentials } from '../model/SnowflakeCredentials';
import { readSnowflakePrivateKey } from './readSnowflakePrivateKey';
import { toSnowflakeAccount } from './toSnowflakeAccount';

// A private key comes first, with the password as its passphrase; otherwise the password is the access token.
export function toSnowflakeCredentials(target: ConnectionTarget): SnowflakeCredentials {
  if (target.credentialsFile) {
    return { kind: 'keyPair', account: toSnowflakeAccount(target.host ?? ''), user: target.user, privateKey: readSnowflakePrivateKey(target.credentialsFile, target.password) };
  }
  if (!target.password) {
    throw new Error(l10n.t('Enter a programmatic access token of the user, or choose the private key of a key pair.'));
  }
  return { kind: 'token', token: target.password };
}
