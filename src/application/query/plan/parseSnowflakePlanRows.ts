import type { QueryResult } from '../../../domain/database/model/QueryResult';
import type { PlanNode } from '../model/PlanNode';

const PLAN_COLUMNS = ['step', 'id', 'parent', 'operation', 'objects', 'alias', 'expressions', 'partitionsTotal', 'partitionsAssigned', 'bytesAssigned'];
const GLOBAL_STATS = 'GlobalStats';
const ROOT_OPERATION = 'QUERY PLAN';

type Row = Readonly<Record<string, unknown>>;
type Draft = { -readonly [Key in keyof PlanNode]: PlanNode[Key] } & { children: Draft[] };

const text = (value: unknown): string => (value === null || value === undefined ? '' : String(value));

function describePartitions(row: Row): string[] {
  const total = text(row.partitionsTotal);
  return total ? [`Partitions ${text(row.partitionsAssigned)} of ${total}`, `Bytes ${text(row.bytesAssigned)}`] : [];
}

function toDraft(row: Row, totalBytes: number): Draft {
  const details = [text(row.expressions), text(row.alias) && `alias ${text(row.alias)}`, ...describePartitions(row)].filter(Boolean);
  const bytes = Number(row.bytesAssigned) || 0;
  return { operation: text(row.operation), relation: text(row.objects) || undefined, details, selfShare: totalBytes > 0 ? bytes / totalBytes : 0, children: [] };
}

// EXPLAIN USING TABULAR gives each step an id and the id of its parent, after a GlobalStats row on the whole query.
// The share of each step is the part of the bytes it reads, the cost Snowflake shows.
export function parseSnowflakePlanRows(result: QueryResult): PlanNode | undefined {
  if (result.columns.length !== PLAN_COLUMNS.length || !PLAN_COLUMNS.every((name, index) => result.columns[index] === name)) {
    return undefined;
  }
  const rows: Row[] = result.rows.map((row) => Object.fromEntries(PLAN_COLUMNS.map((name, index) => [name, row[index]])));
  const stats = rows.find((row) => row.operation === GLOBAL_STATS);
  const steps = rows.filter((row) => row !== stats);
  const totalBytes = Number(stats?.bytesAssigned) || 0;
  const drafts = new Map(steps.map((row) => [`${text(row.step)}:${text(row.id)}`, toDraft(row, totalBytes)]));
  const roots: Draft[] = [];
  steps.forEach((row) => {
    const draft = drafts.get(`${text(row.step)}:${text(row.id)}`);
    const parent = drafts.get(`${text(row.step)}:${text(row.parent)}`);
    if (draft) {
      (row.parent === null || row.parent === undefined || !parent ? roots : parent.children).push(draft);
    }
  });
  const details = stats ? describePartitions(stats) : [];
  return roots.length === 1 && details.length === 0 ? roots[0] : { operation: ROOT_OPERATION, details, selfShare: 0, children: roots };
}
