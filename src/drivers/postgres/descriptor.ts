import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { postgresDialect } from './postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolvePostgresCredentials } from './resolvePostgresCredentials';

export const postgresDriver: DriverDescriptor = {
  id: 'postgres',
  label: 'PostgreSQL',
  defaultPort: 5432,
  connectionSchemes: ['postgres', 'postgresql'],
  defaultNamespace: 'public',
  isConnectionScopedToDatabase: true,
  dialect: postgresDialect,
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)(postgres|postgis|timescaledb|pgvector|supabase\/postgres)/i],
    resolveCredentials: resolvePostgresCredentials,
  },
};
