import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { fullCapabilities } from '../standard/fullCapabilities';
import { duckdbDialect } from './duckdbDialect';
import { readDuckDbConnectionString } from './readDuckDbConnectionString';

// The DuckDB library is native and downloaded on first use; the database is a file, as with SQLite.
export const duckdbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'duckdb',
  label: 'DuckDB',
  monogram: 'Dk',
  note: () => l10n.t('Analytics in a single file'),
  category: 'embedded',
  defaultPort: 0,
  connectionSchemes: ['duckdb'],
  defaultNamespace: 'main',
  databaseFile: { extensions: ['duckdb', 'ddb', 'db'] },
  dialect: duckdbDialect,
  capabilities: { ...fullCapabilities, clientCertificates: false },
  authentication: 'optional',
  readConnectionString: readDuckDbConnectionString,
};
