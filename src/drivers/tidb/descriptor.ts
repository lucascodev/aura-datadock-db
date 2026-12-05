import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveTidbCredentials } from './resolveTidbCredentials';

export const tidbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'tidb',
  label: 'TiDB',
  monogram: 'Ti',
  note: () => l10n.t('MySQL wire protocol'),
  category: 'distributed',
  defaultPort: 4000,
  connectionSchemes: ['tidb'],
  dialect: { ...mysqlDialect, assistantName: 'TiDB' },
  capabilities: fullCapabilities,
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)tidb/i],
    resolveCredentials: resolveTidbCredentials,
  },
};
