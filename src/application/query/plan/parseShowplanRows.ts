import type { QueryResult } from '../../../domain/database/model/QueryResult';
import type { PlanNode } from '../model/PlanNode';
import { withCostShares } from './withCostShares';

interface ShowplanStep {
  readonly id: number;
  readonly parent: number;
  readonly operation: string;
  readonly logical: string;
  readonly argument: string;
  readonly rows: number;
  readonly cost: number;
}

const OBJECT_NAME = /OBJECT:\(([^)]*)\)/;

function readSteps(result: QueryResult): ShowplanStep[] {
  const at = (name: string) => result.columns.indexOf(name);
  const [id, parent, physical, logical, argument, rows, cost] = ['NodeId', 'Parent', 'PhysicalOp', 'LogicalOp', 'Argument', 'EstimateRows', 'TotalSubtreeCost'].map(at);
  return result.rows
    .filter((row) => typeof row[physical] === 'string' && row[physical] !== '')
    .map((row) => ({
      id: Number(row[id]),
      parent: Number(row[parent]),
      operation: String(row[physical]),
      logical: String(row[logical] ?? ''),
      argument: String(row[argument] ?? ''),
      rows: Number(row[rows]),
      cost: Number(row[cost]),
    }));
}

type Draft = Omit<PlanNode, 'selfShare' | 'children'> & { children: Draft[] };

function toDraft(step: ShowplanStep): Draft {
  const objectName = OBJECT_NAME.exec(step.argument)?.[1];
  const details = [step.logical !== step.operation ? step.logical : '', objectName ? '' : step.argument].filter((detail) => detail.trim() !== '');
  return { operation: step.operation, ...(objectName ? { relation: objectName } : {}), details, estimatedRows: step.rows, totalCost: step.cost, children: [] };
}

// SHOWPLAN_ALL returns one row per step with its NodeId and the NodeId of its parent; the first row is the statement.
export function parseShowplanRows(result: QueryResult): PlanNode | undefined {
  if (!['NodeId', 'Parent', 'PhysicalOp', 'TotalSubtreeCost'].every((name) => result.columns.includes(name))) {
    return undefined;
  }
  const steps = readSteps(result);
  const drafts = new Map(steps.map((step) => [step.id, toDraft(step)]));
  const roots: Draft[] = [];
  for (const step of steps) {
    const parent = drafts.get(step.parent);
    (parent ? parent.children : roots).push(drafts.get(step.id) as Draft);
  }
  return roots[0] ? withCostShares(roots[0]) : undefined;
}
