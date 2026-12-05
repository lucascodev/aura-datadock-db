import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';

export const neonDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'neon',
  label: 'Neon',
  monogram: 'Ne',
  note: () => l10n.t('Serverless PostgreSQL'),
  category: 'relational',
  defaultPort: 5432,
  connectionSchemes: ['neon'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'PostgreSQL (Neon)' },
  capabilities: fullCapabilities,
  authentication: 'password',
  isPreview: true,
};
