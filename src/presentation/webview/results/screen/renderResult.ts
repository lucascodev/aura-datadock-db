import type { ResultSetView, ResultsViewState } from '../../../contracts/ResultsMessages';
import type { ResultsContext } from '../model/ResultsContext';
import { renderRows } from '../rows/renderRows';
import { renderPlanResult } from '../plan/renderPlanResult';
import { renderErrorView } from './renderErrorView';
import { renderResultHeader } from './renderResultHeader';

export function renderResult(context: ResultsContext, result: ResultSetView, done: Extract<ResultsViewState, { phase: 'done' }>): HTMLElement[] {
  if (result.status === 'error') {
    return [renderResultHeader(result), renderErrorView(context, result, done.results.length)];
  }
  if (result.status === 'command') {
    return [renderResultHeader(result)];
  }
  return result.plan ? renderPlanResult(context, result, result.plan) : renderRows(context, result, done);
}
