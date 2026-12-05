import type { PlanNode } from '../model/PlanNode';
import { withCostShares } from './withCostShares';

interface DraftNode {
  readonly operation: string;
  readonly relation?: string;
  readonly details: string[];
  readonly estimatedRows: number;
  readonly totalCost: number;
  readonly children: DraftNode[];
}

const NODE_LINE = /^(\s*)(?:->\s+)?(.+?)\s+\(cost=[\d.]+\.\.([\d.]+) rows=(\d+) width=\d+\)/;
const RELATION = /^(.+?) ((?:on|using) .+)$/;

function toDraft(label: string, totalCost: string, rows: string): DraftNode {
  const relation = RELATION.exec(label);
  return {
    operation: relation ? relation[1] : label,
    ...(relation ? { relation: relation[2] } : {}),
    details: [],
    estimatedRows: Number(rows),
    totalCost: Number(totalCost),
    children: [],
  };
}

// Reads the text EXPLAIN prints: a step per line with its cost, nested by indentation, and the lines without a cost
// (Filter, Sort Key…) describing the step above them. Gives nothing for text in any other shape, such as CockroachDB's.
export function parsePostgresTextPlan(lines: readonly string[]): PlanNode | undefined {
  const stack: { readonly indent: number; readonly node: DraftNode }[] = [];
  let root: DraftNode | undefined;
  for (const line of lines) {
    const match = NODE_LINE.exec(line);
    if (!match) {
      stack.at(-1)?.node.details.push(line.trim());
      continue;
    }
    const indent = match[1].length;
    const node = toDraft(match[2], match[3], match[4]);
    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }
    stack.at(-1)?.node.children.push(node);
    root ??= node;
    stack.push({ indent, node });
  }
  return root ? withCostShares(root) : undefined;
}
