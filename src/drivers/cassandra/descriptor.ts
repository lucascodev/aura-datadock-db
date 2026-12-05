import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { cqlDialect } from './cqlDialect';
import { resolveCassandraCredentials } from './resolveCassandraCredentials';

// Keyspaces are the namespaces. Rows are edited by their whole primary key, with lightweight transactions so a save
// knows whether the row was there.
export const cassandraDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'cassandra',
  label: 'Apache Cassandra',
  monogram: 'Ca',
  note: () => l10n.t('Wide-column, keyspaces and CQL'),
  category: 'distributed',
  defaultPort: 9042,
  connectionSchemes: ['cassandra'],
  dialect: cqlDialect,
  capabilities: { rowEditing: true, structureEditing: false, clientCertificates: true },
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)cassandra(:|$)/i],
    resolveCredentials: resolveCassandraCredentials,
  },
};
