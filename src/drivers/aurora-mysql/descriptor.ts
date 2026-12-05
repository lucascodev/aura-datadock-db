import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { fullCapabilities } from '../standard/fullCapabilities';

export const auroraMysqlDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'aurora-mysql',
  label: 'Aurora MySQL',
  monogram: 'Am',
  note: () => l10n.t('Amazon Aurora, MySQL edition'),
  category: 'relational',
  defaultPort: 3306,
  connectionSchemes: ['aurora-mysql'],
  dialect: { ...mysqlDialect, assistantName: 'Amazon Aurora MySQL' },
  capabilities: fullCapabilities,
  authentication: 'password',
  isPreview: true,
};
