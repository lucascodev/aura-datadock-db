import type { PlanNode } from '../../../../application/query/model/PlanNode';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import { findCostliestStep } from './findCostliestStep';

const PERCENT = 100;

function formatShare(share: number): string {
  const percent = share * PERCENT;
  return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`;
}

// Some databases, such as SQLite, give the steps of a plan without any cost.
function hasCosts(plan: PlanNode): boolean {
  return plan.totalCost !== undefined;
}

function renderSummary(plan: PlanNode, costliest: PlanNode): HTMLElement {
  const card = (label: string, value: string, className = 'plan-card') =>
    createElement('div', { className }, [createElement('span', { className: 'plan-card-label', text: label }), createElement('strong', { text: value })]);
  return createElement('div', { className: 'plan-summary' }, [
    card(l10n.t('Estimated total cost'), plan.totalCost === undefined ? '—' : plan.totalCost.toFixed(2)),
    card(l10n.t('Estimated rows'), plan.estimatedRows === undefined ? '—' : String(plan.estimatedRows)),
    ...(hasCosts(plan) ? [card(l10n.t('Costliest step'), l10n.t('{0} · {1} of the cost', [costliest.operation, costliest.relation].filter(Boolean).join(' '), formatShare(costliest.selfShare)), 'plan-card warn')] : []),
  ]);
}

function renderStep(step: PlanNode, depth: number, costliest: PlanNode | undefined): HTMLElement[] {
  const bar = createElement('span', { className: 'plan-bar-fill' });
  bar.style.width = `${Math.max(1, step.selfShare * PERCENT)}%`;
  const item = createElement('li', { className: step === costliest ? 'plan-step costliest' : 'plan-step' }, [
    createElement('div', { className: 'plan-step-text' }, [
      createElement('span', { className: 'plan-step-title' }, [createElement('strong', { text: step.operation }), createElement('span', { className: 'plan-relation', text: step.relation ?? '' })]),
      createElement('span', { className: 'plan-details', text: step.details.join(' · ') }),
    ]),
    createElement('span', { className: 'plan-rows', text: step.estimatedRows === undefined ? '' : l10n.t('{0} rows', step.estimatedRows) }),
    ...(costliest ? [createElement('span', { className: 'plan-bar' }, [bar]), createElement('span', { className: 'plan-share', text: formatShare(step.selfShare) })] : []),
  ]);
  item.style.setProperty('--plan-depth', String(depth));
  return [item, ...step.children.flatMap((child) => renderStep(child, depth + 1, costliest))];
}

// The steps as a tree, each with a bar for the share of the cost it adds on its own, so the slow part stands out.
export function renderPlanView(plan: PlanNode): HTMLElement {
  const costliest = findCostliestStep(plan);
  const steps = createElement('ol', { className: 'plan-steps' }, renderStep(plan, 0, hasCosts(plan) ? costliest : undefined));
  steps.setAttribute('aria-label', l10n.t('Plan steps'));
  return createElement('div', { className: 'plan-view' }, [
    renderSummary(plan, costliest),
    steps,
    createElement('span', { className: 'muted', text: l10n.t('Estimated by the database without running the query. The bar is the share of the cost each step adds on its own; Raw shows the plan as the database returned it.') }),
  ]);
}
