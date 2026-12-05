import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveCockroachCredentials } from './resolveCockroachCredentials';

export const cockroachdbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'cockroachdb',
  label: 'CockroachDB',
  monogram: 'Cr',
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
