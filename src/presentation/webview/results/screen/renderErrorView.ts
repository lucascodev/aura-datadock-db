import { locateErrorPosition } from '../../../../application/query/analysis/positions/locateErrorPosition';
import type { ResultSetView } from '../../../contracts/ResultsMessages';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import type { ResultsContext } from '../model/ResultsContext';

type ErrorResult = Extract<ResultSetView, { status: 'error' }>;

// Shown as psql shows it: the line of the statement and a caret under the character the database pointed at.
function renderLocation(result: ErrorResult): HTMLElement[] {
  const location = result.position === undefined ? undefined : locateErrorPosition(result.sql, result.position);
  if (!location) {
    return [];
  }
  const prefix = l10n.t('LINE {0}:', location.lineNumber) + ' ';
  const caret = createElement('span', { className: 'error-caret', text: `${' '.repeat(prefix.length + location.column)}^` });
  return [createElement('pre', { className: 'error-location', text: `${prefix}${location.lineText}\n` }, [caret])];
}

export function renderErrorView(context: ResultsContext, result: ErrorResult, total: number): HTMLElement {
  const hint = result.hint ? [createElement('div', { className: 'error-hint', text: result.hint })] : [];
  return createElement('div', { className: 'error-view' }, [
    createElement('div', { className: 'muted', text: l10n.t('Statement {0} of {1}', context.session.resultIndex + 1, total) }),
    createElement('div', { className: 'banner error error-box' }, [
      createElement('div', { className: 'error-message', text: result.message }),
      ...renderLocation(result),
      ...hint,
    ]),
    createElement('div', { className: 'error-actions' }, [
      createElement('button', { className: 'secondary', text: l10n.t('Copy error'), onClick: () => context.host.postMessage({ type: 'copyText', text: result.message }) }),
    ]),
  ]);
}
