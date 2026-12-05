import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { fullCapabilities } from '../standard/fullCapabilities';
import { readSqlServerConnectionString } from './readSqlServerConnectionString';
import { resolveSqlServerCredentials } from './resolveSqlServerCredentials';
import { sqlserverDialect } from './sqlserverDialect';

export const sqlserverDriver: DriverDescriptor = {
  id: 'sqlserver',
  label: 'SQL Server',
  monogram: 'Ss',
  category: 'relational',
  defaultPort: 1433,
  connectionSchemes: ['sqlserver', 'mssql'],
  defaultNamespace: 'dbo',
  isConnectionScopedToDatabase: true,
  dialect: sqlserverDialect,
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)mssql\/server/i, /(^|\/)azure-sql-edge/i],
    resolveCredentials: resolveSqlServerCredentials,
  },
  readConnectionString: readSqlServerConnectionString,
};
