import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';

// The notice holds the outcome of a copy or a save, next to the rows it was about.
export function renderResultFooter(summary: HTMLElement, executedAt: number): HTMLElement {
  const ranAt = new Date(executedAt).toLocaleString(document.documentElement.lang || undefined);
  const notice = createElement('span', { className: 'result-notice' });
  notice.setAttribute('role', 'status');
  return createElement('div', { className: 'result-footer' }, [
    summary,
    createElement('span', { text: ranAt }),
    notice,
    createElement('span', { className: 'spacer-flex' }),
    createElement('span', { text: l10n.t('Double-click a cell to open its value in an editor') }),
  ]);
}
