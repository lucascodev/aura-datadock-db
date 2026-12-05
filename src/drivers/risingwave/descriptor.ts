import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { browsingCapabilities } from '../standard/browsingCapabilities';
import { resolveRisingwaveCredentials } from './resolveRisingwaveCredentials';

export const risingwaveDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'risingwave',
  label: 'RisingWave',
  monogram: 'Rw',
  note: () => l10n.t('Streaming SQL, PostgreSQL wire protocol'),
  category: 'analytical',
  defaultPort: 4566,
  connectionSchemes: ['risingwave'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'RisingWave (streaming database with PostgreSQL syntax)' },
  capabilities: browsingCapabilities,
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)risingwave/i],
    resolveCredentials: resolveRisingwaveCredentials,
  },
};
