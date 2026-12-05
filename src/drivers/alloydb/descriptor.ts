import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';

export const alloydbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'alloydb',
  label: 'AlloyDB',
  monogram: 'Al',
  note: () => l10n.t('PostgreSQL on Google Cloud'),
  category: 'relational',
  defaultPort: 5432,
  connectionSchemes: ['alloydb'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'PostgreSQL (AlloyDB)' },
  capabilities: fullCapabilities,
  authentication: 'password',
  isPreview: true,
};
