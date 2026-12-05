import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveYugabyteCredentials } from './resolveYugabyteCredentials';

export const yugabytedbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'yugabytedb',
  label: 'YugabyteDB',
  monogram: 'Yb',
  note: () => l10n.t('PostgreSQL wire protocol'),
  category: 'distributed',
  defaultPort: 5433,
  connectionSchemes: ['yugabytedb'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'YugabyteDB' },
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)yugabyte/i],
    resolveCredentials: resolveYugabyteCredentials,
  },
};
