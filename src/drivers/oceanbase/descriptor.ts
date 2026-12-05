import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { fullCapabilities } from '../standard/fullCapabilities';

export const oceanbaseDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'oceanbase',
  label: 'OceanBase',
  monogram: 'Ob',
  note: () => l10n.t('Distributed, MySQL mode'),
  category: 'distributed',
  defaultPort: 2881,
  connectionSchemes: ['oceanbase'],
  dialect: { ...mysqlDialect, assistantName: 'OceanBase in MySQL mode' },
  capabilities: fullCapabilities,
  authentication: 'password',
  isPreview: true,
};
