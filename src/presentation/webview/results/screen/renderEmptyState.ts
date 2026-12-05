import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import { createIcon } from '../../shared/dom/createIcon';

export function renderEmptyState(): HTMLElement {
  return createElement('div', { className: 'empty-state' }, [
    createIcon('grid'),
    createElement('strong', { text: l10n.t('The query was canceled before it started.') }),
    createElement('span', { className: 'muted', text: l10n.t('Ctrl+Enter runs the statement under the cursor and Ctrl+Shift+Enter runs every statement in the file. Each one gets its own result.') }),
  ]);
}
