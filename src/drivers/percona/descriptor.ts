import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveMysqlCredentials } from '../mysql/resolveMysqlCredentials';

export const perconaDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'percona',
  label: 'Percona Server',
  monogram: 'Pc',
  note: () => l10n.t('Compatible with MySQL'),
  category: 'relational',
  defaultPort: 3306,
  connectionSchemes: ['percona'],
  dialect: { ...mysqlDialect, assistantName: 'Percona Server for MySQL' },
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)percona/i],
    resolveCredentials: resolveMysqlCredentials,
  },
};
