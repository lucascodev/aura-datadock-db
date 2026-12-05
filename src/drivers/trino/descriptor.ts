import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { browsingCapabilities } from '../standard/browsingCapabilities';
import { trinoDialect } from './trinoDialect';

// Catalogs are shown as databases and their schemas as namespaces; the data stays in the sources behind each catalog.
export const trinoDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'trino',
  label: 'Trino',
  monogram: 'Tr',
  note: () => l10n.t('One SQL over many data sources'),
  category: 'analytical',
  defaultPort: 8080,
  connectionSchemes: ['trino'],
  isConnectionScopedToDatabase: true,
  dialect: trinoDialect,
  // Writes depend on the connector behind each catalog and run without a transaction, so the table screen only reads.
  capabilities: browsingCapabilities,
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)trino(db\/trino)?(:|$)/i],
    // The image accepts any user and asks for no password.
    resolveCredentials: () => ({ user: 'trino' }),
  },
};
