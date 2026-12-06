import type { QueryResult } from '../../../domain/database/model/QueryResult';
import type { PlanNode } from '../model/PlanNode';
import { parseHanaPlanRows } from './parseHanaPlanRows';
import { parsePostgresTextPlan } from './parsePostgresTextPlan';
import { parseShowplanRows } from './parseShowplanRows';
import { parseSnowflakePlanRows } from './parseSnowflakePlanRows';
import { parseSqlitePlanRows } from './parseSqlitePlanRows';

const POSTGRES_PLAN_COLUMN = 'QUERY PLAN';

// The plan is recognized by the shape of the result, so every driver that prints the same shape gets the same view.
export function readQueryPlan(result: QueryResult): PlanNode | undefined {
  if (result.columns.length === 1 && result.columns[0] === POSTGRES_PLAN_COLUMN) {
    return parsePostgresTextPlan(result.rows.map((row) => String(row[0] ?? '')));
  }
  return parseShowplanRows(result) ?? parseSqlitePlanRows(result) ?? parseSnowflakePlanRows(result) ?? parseHanaPlanRows(result);
}
