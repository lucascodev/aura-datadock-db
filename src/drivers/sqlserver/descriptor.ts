import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { fullCapabilities } from '../standard/fullCapabilities';
import { readSqlServerConnectionString } from './readSqlServerConnectionString';
import { resolveSqlServerCredentials } from './resolveSqlServerCredentials';
import { sqlserverDialect } from './sqlserverDialect';

export const sqlserverDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'sqlserver',
  label: 'SQL Server',
  monogram: 'Ss',
  note: () => l10n.t('Named instances and Windows sign-in'),
  category: 'relational',
  defaultPort: 1433,
  connectionSchemes: ['sqlserver', 'mssql'],
  defaultNamespace: 'dbo',
  isConnectionScopedToDatabase: true,
  dialect: sqlserverDialect,
  // TDS encrypts the connection, but SQL Server never asks the client for a certificate.
  capabilities: { ...fullCapabilities, clientCertificates: false },
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)mssql\/server/i, /(^|\/)azure-sql-edge/i],
    resolveCredentials: resolveSqlServerCredentials,
  },
  readConnectionString: readSqlServerConnectionString,
};
