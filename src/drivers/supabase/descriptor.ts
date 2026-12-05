import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolvePostgresCredentials } from '../postgres/resolvePostgresCredentials';

export const supabaseDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'supabase',
  label: 'Supabase',
  monogram: 'Sb',
  note: () => l10n.t('PostgreSQL by Supabase'),
  category: 'relational',
  defaultPort: 5432,
  connectionSchemes: ['supabase'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'PostgreSQL (Supabase)' },
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)supabase\/postgres/i],
    resolveCredentials: resolvePostgresCredentials,
  },
};
