import type { PlanNode } from '../../../../application/query/model/PlanNode';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import { createIconButton } from '../../shared/dom/createIconButton';
import { ResultGrid } from '../grid/ResultGrid';
import type { ResultsContext } from '../model/ResultsContext';
import type { RowsResult } from '../model/RowsResult';
import { renderResultHeader } from '../screen/renderResultHeader';
import { renderPlanView } from './renderPlanView';

function createRawGrid(context: ResultsContext, result: RowsResult): ResultGrid {
  return new ResultGrid(result.columns, result.rows, {
    onCountChange: () => undefined,
    onOpenValue: (text) => context.host.postMessage({ type: 'openValue', text }),
    onSelectionChange: () => undefined,
  });
}

// A plan opens as a tree; Raw keeps the rows exactly as the database returned them.
export function renderPlanResult(context: ResultsContext, result: RowsResult, plan: PlanNode): HTMLElement[] {
  const planView = renderPlanView(plan);
  const grid = createRawGrid(context, result);
  grid.element.hidden = true;
  const buttons: HTMLButtonElement[] = [];
  const show = (isPlan: boolean): void => {
    planView.hidden = !isPlan;
    grid.element.hidden = isPlan;
    buttons.forEach((button, index) => button.classList.toggle('active', (index === 0) === isPlan));
    if (!isPlan) {
      queueMicrotask(() => grid.mount());
    }
  };
  buttons.push(
    createIconButton({ icon: 'chartBar', text: l10n.t('Plan'), title: l10n.t('Plan'), onClick: () => show(true) }),
    createIconButton({ icon: 'grid', text: l10n.t('Raw'), title: l10n.t('Raw'), onClick: () => show(false) }),
  );
  buttons[0].classList.add('active');
  const switcher = createElement('span', { className: 'segmented view-switch' }, buttons);
  return [renderResultHeader(result, [switcher]), planView, grid.element];
}
