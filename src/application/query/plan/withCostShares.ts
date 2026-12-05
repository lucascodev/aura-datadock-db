import type { PlanNode } from '../model/PlanNode';

type CostedNode = Omit<PlanNode, 'selfShare' | 'children'> & { readonly children: readonly CostedNode[] };

// Plan costs include every step below, so a step's own cost is its total minus the totals of its children.
export function withCostShares(node: CostedNode, rootCost = node.totalCost ?? 0): PlanNode {
  const childCost = node.children.reduce((sum, child) => sum + (child.totalCost ?? 0), 0);
  const ownCost = Math.max(0, (node.totalCost ?? 0) - childCost);
  return {
    ...node,
    selfShare: rootCost > 0 ? Math.min(1, ownCost / rootCost) : 0,
    children: node.children.map((child) => withCostShares(child, rootCost)),
  };
}
