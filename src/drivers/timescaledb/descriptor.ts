import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolvePostgresCredentials } from '../postgres/resolvePostgresCredentials';

export const timescaledbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'timescaledb',
  label: 'TimescaleDB',
  monogram: 'Ts',
  note: () => l10n.t('Time series on PostgreSQL'),
  category: 'analytical',
  defaultPort: 5432,
  connectionSchemes: ['timescaledb'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'TimescaleDB (PostgreSQL with the timescaledb extension)' },
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)timescaledb/i],
    resolveCredentials: resolvePostgresCredentials,
  },
};
