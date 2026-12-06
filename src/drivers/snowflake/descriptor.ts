import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { browsingCapabilities } from '../standard/browsingCapabilities';
import { snowflakeDialect } from './snowflakeDialect';

// Databases are listed under the account and their schemas are the namespaces. Every statement goes through the SQL
// API in a session of its own, so a save could not run in one transaction: the table screen only reads. Compute is
// billed by the second a warehouse runs. Single-factor password sign-in is being retired, so a user signs in with a
// programmatic access token or a key pair.
export const snowflakeDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'snowflake',
  label: 'Snowflake',
  monogram: 'Sf',
  note: () => l10n.t('Cloud data warehouse, through its SQL API'),
  category: 'analytical',
  defaultPort: 443,
  hostField: {
    label: () => l10n.t('Account host'),
    hint: () => l10n.t('The host of the account, as myorg-myaccount.snowflakecomputing.com.'),
  },
  passwordField: {
    label: () => l10n.t('Access token'),
    hint: () => l10n.t('A programmatic access token of the user. With a private key, the passphrase of the key, when it has one.'),
  },
  credentialsFileField: {
    label: () => l10n.t('Private key'),
    hint: () => l10n.t('Optional. The private key of a key pair set for the user, as a PEM file, used in place of a token.'),
  },
  connectionOptions: [
    { name: 'warehouse', label: () => l10n.t('Warehouse'), hint: () => l10n.t('Optional. The default warehouse of the user is used when empty.') },
    { name: 'role', label: () => l10n.t('Role'), hint: () => l10n.t('Optional. The default role of the user is used when empty.') },
  ],
  connectionSchemes: ['snowflake'],
  isConnectionScopedToDatabase: true,
  dialect: snowflakeDialect,
  capabilities: browsingCapabilities,
  authentication: 'passwordOrKeyFile',
  isPreview: true,
};
