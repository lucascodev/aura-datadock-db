import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { fullCapabilities } from '../standard/fullCapabilities';
import { oracleDialect } from './oracleDialect';
import { readOracleConnectionString } from './readOracleConnectionString';
import { resolveOracleCredentials } from './resolveOracleCredentials';

// The database field holds the service name, such as FREEPDB1; schemas are the users of that database. The driver
// library, node-oracledb in its thin mode, is downloaded on first use.
export const oracleDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'oracle',
  label: 'Oracle',
  monogram: 'Or',
  note: () => l10n.t('Schemas, PL/SQL and services'),
  category: 'relational',
  defaultPort: 1521,
  connectionSchemes: ['oracle'],
  dialect: oracleDialect,
  // The thin driver presents no client certificate; TLS checks the server against the CA file.
  capabilities: { ...fullCapabilities, clientCertificates: false },
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)database\/(free|enterprise|express)(:|$)/i, /(^|\/)oracle-(free|xe)(:|$)/i],
    resolveCredentials: resolveOracleCredentials,
  },
  readConnectionString: readOracleConnectionString,
};
