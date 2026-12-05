import { summarizeSql } from '../../../../application/query/analysis/statements/summarizeSql';
import type { ResultSetView } from '../../../contracts/ResultsMessages';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import { createIcon } from '../../shared/dom/createIcon';
import type { ResultsContext } from '../model/ResultsContext';

const LABEL_CHARACTERS = 48;

function describeOutcome(result: ResultSetView): string {
  if (result.status === 'error') {
    return l10n.t('Failed · {0} ms', result.durationMs);
  }
  if (result.status === 'command') {
    return l10n.t('{0} row(s) affected · {1} ms', result.affectedRows, result.durationMs);
  }
  return l10n.t('{0} row(s) · {1} ms', result.rows.length, result.durationMs);
}

function renderItem(context: ResultsContext, result: ResultSetView, index: number): HTMLElement {
  const isFailed = result.status === 'error';
  const isCurrent = index === context.session.resultIndex;
  const item = createElement('button', {
    className: ['statement', isCurrent ? 'active' : '', isFailed ? 'failed' : ''].filter(Boolean).join(' '),
    title: result.sql,
    onClick: () => {
      context.session.selectResult(index);
      context.rerender();
    },
  }, [
    createElement('span', { className: 'statement-status' }, [createIcon(isFailed ? 'cancel' : 'check')]),
    createElement('span', { className: 'statement-text' }, [
      createElement('span', { className: 'statement-sql', text: `${index + 1}. ${summarizeSql(result.sql, LABEL_CHARACTERS)}` }),
      createElement('span', { className: 'statement-meta', text: describeOutcome(result) }),
    ]),
  ]);
  item.setAttribute('aria-current', String(isCurrent));
  return item;
}

// One entry per statement of the run, with how it ended, so a failure in a long script is found at a glance.
export function renderStatementRail(context: ResultsContext, results: readonly ResultSetView[]): HTMLElement {
  const rail = createElement('nav', { className: 'statement-rail' }, [
    createElement('span', { className: 'rail-heading', text: l10n.t('This run · {0} statements', results.length) }),
    ...results.map((result, index) => renderItem(context, result, index)),
  ]);
  rail.setAttribute('aria-label', l10n.t('Statements of this run'));
  return rail;
}
