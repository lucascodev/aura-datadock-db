import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveCockroachCredentials } from './resolveCockroachCredentials';

export const cockroachdbDriver: DriverDescriptor = {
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
