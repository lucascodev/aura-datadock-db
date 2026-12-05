import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from './postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolvePostgresCredentials } from './resolvePostgresCredentials';

export const postgresDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'postgres',
  label: 'PostgreSQL',
  monogram: 'Pg',
  note: () => l10n.t('Schemas, views and JSON'),
  category: 'relational',
  defaultPort: 5432,
  connectionSchemes: ['postgres', 'postgresql'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: postgresDialect,
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    // supabase/postgres is the Supabase driver, though it holds the word postgres.
    imagePatterns: [/(^|(?<!supabase)\/)(postgres|postgis|pgvector)/i],
    resolveCredentials: resolvePostgresCredentials,
  },
};
