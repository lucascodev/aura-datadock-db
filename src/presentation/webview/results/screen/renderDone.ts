import type { ResultsViewState } from '../../../contracts/ResultsMessages';
import { createElement } from '../../shared/dom/createElement';
import type { ResultsContext } from '../model/ResultsContext';
import { renderEmptyState } from './renderEmptyState';
import { renderResult } from './renderResult';
import { renderStatementRail } from './renderStatementRail';

export function renderDone(context: ResultsContext, done: Extract<ResultsViewState, { phase: 'done' }>): void {
  if (done.results.length === 0) {
    context.app.replaceChildren(renderEmptyState());
    return;
  }
  const rail = done.results.length > 1 ? [renderStatementRail(context, done.results)] : [];
  const result = done.results[context.session.resultIndex];
  const pane = createElement('div', { className: 'result-pane' }, renderResult(context, result, done));
  context.app.replaceChildren(createElement('div', { className: 'results-layout' }, [...rail, pane]));
}
