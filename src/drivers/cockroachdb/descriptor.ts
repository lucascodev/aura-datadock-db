import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveCockroachCredentials } from './resolveCockroachCredentials';

export const cockroachdbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'cockroachdb',
  label: 'CockroachDB',
  monogram: 'Cr',
  note: () => l10n.t('PostgreSQL wire protocol'),
  category: 'distributed',
  defaultPort: 26257,
  connectionSchemes: ['cockroachdb'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'CockroachDB' },
  capabilities: fullCapabilities,
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)cockroach/i],
    resolveCredentials: resolveCockroachCredentials,
  },
};
