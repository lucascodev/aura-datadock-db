import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { postgresDialect } from '../postgres/postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveYugabyteCredentials } from './resolveYugabyteCredentials';

export const yugabytedbDriver: DriverDescriptor = {
  id: 'yugabytedb',
  label: 'YugabyteDB',
  monogram: 'Yb',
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
