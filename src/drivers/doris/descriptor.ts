import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { browsingCapabilities } from '../standard/browsingCapabilities';

export const dorisDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'doris',
  label: 'Apache Doris',
  monogram: 'Do',
  note: () => l10n.t('Analytics, MySQL wire protocol'),
  category: 'analytical',
  defaultPort: 9030,
  connectionSchemes: ['doris'],
  dialect: { ...mysqlDialect, assistantName: 'Apache Doris (MySQL syntax, analytical)' },
  capabilities: browsingCapabilities,
  authentication: 'optional',
  isPreview: true,
};
