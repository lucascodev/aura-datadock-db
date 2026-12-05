import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { postgresDialect } from './postgresDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolvePostgresCredentials } from './resolvePostgresCredentials';

export const postgresDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'postgres',
  label: 'PostgreSQL',
  monogram: 'Pg',
  category: 'relational',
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
