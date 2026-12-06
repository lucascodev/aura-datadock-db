import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { fullCapabilities } from '../standard/fullCapabilities';
import { db2Dialect } from './db2Dialect';
import { resolveDb2Credentials } from './resolveDb2Credentials';

// Schemas are the namespaces of the database the connection names. The library of IBM is native and is downloaded on
// first use with the CLI driver it needs.
export const db2Driver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'db2',
  label: 'IBM Db2',
  monogram: 'Db',
  note: () => l10n.t('Database of IBM for Linux, UNIX and Windows'),
  category: 'relational',
  defaultPort: 50000,
  databaseField: {
    label: () => l10n.t('Database'),
    hint: () => l10n.t('The name of the database, as created with CREATE DATABASE.'),
  },
  connectionSchemes: ['db2', 'ibmdb2'],
  dialect: db2Dialect,
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    // The Community image, now at icr.io/db2_community/db2 and before at ibmcom/db2.
    imagePatterns: [/(^|\/)db2(:|$)/i],
    resolveCredentials: resolveDb2Credentials,
  },
};
