import type { TableHeaderView } from '../../../contracts/TableEditorMessages';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { AccessMode } from '../model/AccessMode';

// A read-only connection wins: it also blocks writes from the SQL editor, which a browse-only driver still allows.
export function describeAccessMode({ isReadOnly, isRowEditingSupported }: Pick<TableHeaderView, 'isReadOnly' | 'isRowEditingSupported'>): AccessMode {
  if (isReadOnly) {
    return { label: l10n.t('Read-only'), tone: 'warn' };
  }
  if (!isRowEditingSupported) {
    return { label: l10n.t('Browse only'), tone: 'warn' };
  }
  return { label: l10n.t('Writes allowed'), tone: 'ok' };
}
