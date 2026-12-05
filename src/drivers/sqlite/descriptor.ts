import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { fullCapabilities } from '../standard/fullCapabilities';
import { readSqliteConnectionString } from './readSqliteConnectionString';
import { sqliteDialect } from './sqliteDialect';

export const sqliteDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'sqlite',
  label: 'SQLite',
  monogram: 'Sl',
  note: () => l10n.t('A database in a single file'),
  category: 'embedded',
  defaultPort: 0,
  connectionSchemes: ['sqlite'],
  defaultNamespace: 'main',
  databaseFile: { extensions: ['db', 'sqlite', 'sqlite3', 'db3'] },
  dialect: sqliteDialect,
  capabilities: { ...fullCapabilities, clientCertificates: false },
  authentication: 'optional',
  readConnectionString: readSqliteConnectionString,
};
