import type { QueryResult } from '../../../domain/database/model/QueryResult';
import type { PlanNode } from '../model/PlanNode';

const PLAN_COLUMNS = ['id', 'parent', 'notused', 'detail'];
const RELATION = /^(SCAN|SEARCH)\s+(\S+)(.*)$/i;

type Draft = { -readonly [Key in keyof PlanNode]: PlanNode[Key] } & { children: Draft[] };

function toDraft(detail: string): Draft {
  const relation = RELATION.exec(detail);
  return relation
    ? { operation: relation[1].toUpperCase(), relation: relation[2], details: relation[3].trim() ? [relation[3].trim()] : [], selfShare: 0, children: [] }
    : { operation: detail, details: [], selfShare: 0, children: [] };
}

// EXPLAIN QUERY PLAN gives each step an id and the id of its parent, and no costs.
export function parseSqlitePlanRows(result: QueryResult): PlanNode | undefined {
  if (result.columns.length !== PLAN_COLUMNS.length || !PLAN_COLUMNS.every((name, index) => result.columns[index] === name)) {
    return undefined;
  }
  const drafts = new Map<number, Draft>();
  const roots: Draft[] = [];
  for (const row of result.rows) {
    const draft = toDraft(String(row[3] ?? ''));
    drafts.set(Number(row[0]), draft);
    const parent = drafts.get(Number(row[1]));
    (parent ? parent.children : roots).push(draft);
  }
  if (roots.length <= 1) {
    return roots[0];
  }
  return { operation: 'QUERY PLAN', details: [], selfShare: 0, children: roots };
}
