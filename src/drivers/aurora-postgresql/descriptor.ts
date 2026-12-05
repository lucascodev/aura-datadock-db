import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';

export const auroraPostgresqlDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'aurora-postgresql',
  label: 'Aurora PostgreSQL',
  monogram: 'Ap',
  note: () => l10n.t('Amazon Aurora, PostgreSQL edition'),
  category: 'relational',
  defaultPort: 5432,
  connectionSchemes: ['aurora-postgresql'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'Amazon Aurora PostgreSQL' },
  capabilities: fullCapabilities,
  authentication: 'password',
  isPreview: true,
};
