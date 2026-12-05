import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { browsingCapabilities } from '../standard/browsingCapabilities';
import { resolveStarrocksCredentials } from './resolveStarrocksCredentials';

export const starrocksDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'starrocks',
  label: 'StarRocks',
  monogram: 'Sr',
  note: () => l10n.t('Analytics, MySQL wire protocol'),
  category: 'analytical',
  defaultPort: 9030,
  connectionSchemes: ['starrocks'],
  dialect: { ...mysqlDialect, assistantName: 'StarRocks (MySQL syntax, analytical)' },
  capabilities: browsingCapabilities,
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)starrocks/i],
    resolveCredentials: resolveStarrocksCredentials,
  },
};
