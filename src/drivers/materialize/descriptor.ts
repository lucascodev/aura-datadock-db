import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { browsingCapabilities } from '../standard/browsingCapabilities';
import { resolveMaterializeCredentials } from './resolveMaterializeCredentials';

export const materializeDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'materialize',
  label: 'Materialize',
  monogram: 'Mz',
  note: () => l10n.t('Live views, PostgreSQL wire protocol'),
  category: 'analytical',
  defaultPort: 6875,
  connectionSchemes: ['materialize'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: { ...postgresDialect, assistantName: 'Materialize (PostgreSQL syntax, incrementally maintained views)' },
  capabilities: browsingCapabilities,
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)materialize/i],
    resolveCredentials: resolveMaterializeCredentials,
  },
};
