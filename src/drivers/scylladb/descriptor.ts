import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { cassandraDriver } from '../cassandra/descriptor';
import { cqlDialect } from '../cassandra/cqlDialect';

// ScyllaDB speaks the protocol and CQL of Cassandra, so it shares its dialect and adapter.
export const scylladbDriver: SqlDriverDescriptor = {
  ...cassandraDriver,
  id: 'scylladb',
  label: 'ScyllaDB',
  monogram: 'Sy',
  note: () => l10n.t('Cassandra-compatible, in C++'),
  connectionSchemes: ['scylladb'],
  dialect: { ...cqlDialect, assistantName: 'CQL as ScyllaDB runs it' },
  docker: {
    imagePatterns: [/(^|\/)scylladb\/scylla(-enterprise)?(:|$)/i],
    resolveCredentials: () => ({ user: '' }),
  },
};
