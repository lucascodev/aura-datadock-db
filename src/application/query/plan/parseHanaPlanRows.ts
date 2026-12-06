import type { QueryResult } from '../../../domain/database/model/QueryResult';
import type { PlanNode } from '../model/PlanNode';
import { withCostShares } from './withCostShares';

const PLAN_COLUMNS = ['OPERATOR_ID', 'PARENT_OPERATOR_ID', 'OPERATOR_NAME', 'OPERATOR_DETAILS', 'SCHEMA_NAME', 'TABLE_NAME', 'OUTPUT_SIZE', 'SUBTREE_COST'];

type Costed = Parameters<typeof withCostShares>[0];
type Draft = { -readonly [Key in keyof Costed]: Costed[Key] } & { children: Draft[] };

const text = (value: unknown): string => (value === null || value === undefined ? '' : String(value));

function toDraft(row: readonly unknown[]): Draft {
  const [, , operation, details, schema, table, outputSize, subtreeCost] = row;
  const relation = text(table) ? [text(schema), text(table)].filter(Boolean).join('.') : undefined;
  return { operation: text(operation), relation, details: text(details) ? [text(details)] : [], estimatedRows: outputSize === null ? undefined : Number(outputSize), totalCost: Number(subtreeCost) || 0, children: [] };
}

// EXPLAIN_PLAN_TABLE gives each operator an id and the id of its parent, with the estimated rows it outputs and the
// cost of its whole subtree, so the cost of a step alone is its subtree less those of its children.
export function parseHanaPlanRows(result: QueryResult): PlanNode | undefined {
  if (result.columns.length !== PLAN_COLUMNS.length || !PLAN_COLUMNS.every((name, index) => result.columns[index] === name)) {
    return undefined;
  }
  const drafts = new Map(result.rows.map((row) => [text(row[0]), toDraft(row)]));
  const roots: Draft[] = [];
  result.rows.forEach((row) => {
    const draft = drafts.get(text(row[0]));
    const parent = drafts.get(text(row[1]));
    if (draft) {
      (parent ? parent.children : roots).push(draft);
    }
  });
  return roots.length === 1 ? withCostShares(roots[0]) : undefined;
}
