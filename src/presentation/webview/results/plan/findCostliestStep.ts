import type { PlanNode } from '../../../../application/query/model/PlanNode';

export function findCostliestStep(plan: PlanNode): PlanNode {
  return plan.children.map(findCostliestStep).reduce((costliest, step) => (step.selfShare > costliest.selfShare ? step : costliest), plan);
}
