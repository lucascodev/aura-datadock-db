import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { browsingCapabilities } from '../standard/browsingCapabilities';
import { googleSqlDialect } from './googleSqlDialect';
import { resolveBigQueryCredentials } from './resolveBigQueryCredentials';

// The project is the database and its datasets are the namespaces. Queries are billed by the bytes they read, and
// DML on a table being streamed into fails, so the table screen only reads; the editor runs any statement.
export const bigqueryDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'bigquery',
  label: 'BigQuery',
  monogram: 'Bq',
  note: () => l10n.t('Google Cloud data warehouse, datasets and GoogleSQL'),
  category: 'analytical',
  defaultPort: 443,
  defaultHost: 'bigquery.googleapis.com',
  databaseField: {
    label: () => l10n.t('Project'),
    hint: () => l10n.t('The ID of the Google Cloud project. Optional with a service account key, which names its own.'),
  },
  connectionSchemes: ['bigquery'],
  isConnectionScopedToDatabase: true,
  dialect: googleSqlDialect,
  capabilities: browsingCapabilities,
  authentication: 'credentialsFile',
  docker: {
    // The emulator of goccy, the one used to test against BigQuery locally.
    imagePatterns: [/(^|\/)bigquery-emulator(:|$)/i],
    containerPort: 9050,
    resolveCredentials: resolveBigQueryCredentials,
  },
};
