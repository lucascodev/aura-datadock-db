import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { DataViewMode } from '../data/model/DataViewMode';
import type { IconName } from '../../shared/model/IconName';

export const DATA_VIEW_MODES: readonly { readonly id: DataViewMode; readonly label: () => string; readonly title: () => string; readonly icon: IconName }[] = [
  { id: 'grid', label: () => l10n.t('Grid'), title: () => l10n.t('Rows in a grid'), icon: 'grid' },
  { id: 'text', label: () => l10n.t('Text'), title: () => l10n.t('Rows as aligned text'), icon: 'rows' },
  { id: 'record', label: () => l10n.t('Record'), title: () => l10n.t('One row at a time'), icon: 'record' },
];
