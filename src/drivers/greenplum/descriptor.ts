import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';

export const greenplumDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'greenplum',
  label: 'Greenplum',
  monogram: 'Gp',
  note: () => l10n.t('PostgreSQL for data warehouses'),
  category: 'analytical',
  defaultPort: 5432,
  connectionSchemes: ['greenplum'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'Greenplum (PostgreSQL 12)' },
  capabilities: fullCapabilities,
  authentication: 'password',
  isPreview: true,
};
