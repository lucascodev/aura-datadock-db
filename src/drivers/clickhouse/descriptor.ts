import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { browsingCapabilities } from '../standard/browsingCapabilities';
import { clickhouseDialect } from './clickhouseDialect';
import { resolveClickHouseCredentials } from './resolveClickHouseCredentials';

// Databases are shown as namespaces, as in MySQL. The extension speaks the HTTP interface, on port 8123.
export const clickhouseDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'clickhouse',
  label: 'ClickHouse',
  monogram: 'Ch',
  note: () => l10n.t('Column-oriented analytics'),
  category: 'analytical',
  defaultPort: 8123,
  connectionSchemes: ['clickhouse'],
  defaultNamespace: 'default',
  dialect: clickhouseDialect,
  // Updates and deletes are mutations that run later in the background, so the table screen only reads.
  capabilities: browsingCapabilities,
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)clickhouse(-server)?(:|$)/i],
    resolveCredentials: resolveClickHouseCredentials,
  },
};
