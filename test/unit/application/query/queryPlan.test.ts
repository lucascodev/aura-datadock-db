import { describe, expect, it } from 'vitest';
import { readQueryPlan } from '../../../../src/application/query/plan/readQueryPlan';

const POSTGRES_PLAN = [
  'Limit  (cost=412.18..412.20 rows=8 width=48)',
  '  ->  Sort  (cost=412.18..413.21 rows=412 width=48)',
  '        Sort Key: (sum(o.total)) DESC',
  '        ->  Hash Join  (cost=14.27..389.10 rows=612 width=22)',
  '              Hash Cond: (o.customer_id = c.id)',
  '              ->  Seq Scan on orders o  (cost=0.00..373.05 rows=612 width=14)',
  "                    Filter: (status = 'paid'::order_status)",
  '              ->  Hash  (cost=9.12..9.12 rows=412 width=16)',
  '                    ->  Seq Scan on customers c  (cost=0.00..9.12 rows=412 width=16)',
];

describe('readQueryPlan', () => {
  it('nests the steps of a PostgreSQL text plan by their indentation', () => {
    const plan = readQueryPlan({ columns: ['QUERY PLAN'], rows: POSTGRES_PLAN.map((line) => [line]), truncated: false, durationMs: 1 });
    expect(plan?.operation).toBe('Limit');
    const join = plan?.children[0].children[0];
    expect(join?.operation).toBe('Hash Join');
    expect(join?.details).toEqual(['Hash Cond: (o.customer_id = c.id)']);
    expect(join?.children.map((child) => [child.operation, child.relation])).toEqual([['Seq Scan', 'on orders o'], ['Hash', undefined]]);
    expect(join?.children[1].children[0].relation).toBe('on customers c');
  });

  it('gives each step the share of the cost it adds on its own', () => {
    const plan = readQueryPlan({ columns: ['QUERY PLAN'], rows: POSTGRES_PLAN.map((line) => [line]), truncated: false, durationMs: 1 });
    const scan = plan?.children[0].children[0].children[0];
    expect(scan?.selfShare).toBeCloseTo(373.05 / 412.2, 3);
    expect(plan?.children[0].children[0].children[1].selfShare).toBe(0);
  });

  it('builds the tree of a SQL Server SHOWPLAN_ALL from NodeId and Parent', () => {
    const columns = ['StmtText', 'NodeId', 'Parent', 'PhysicalOp', 'LogicalOp', 'Argument', 'EstimateRows', 'TotalSubtreeCost'];
    const rows = [
      ['SELECT * FROM dbo.orders WHERE id = 1', 1, 0, null, null, null, 1, 0.0066],
      ['|--Nested Loops', 2, 1, 'Nested Loops', 'Inner Join', 'OUTER REFERENCES', 1, 0.0066],
      ['|--Index Seek', 3, 2, 'Index Seek', 'Index Seek', 'OBJECT:([shop].[dbo].[orders].[PK_orders] AS [o])', 1, 0.0033],
    ];
    const plan = readQueryPlan({ columns, rows, truncated: false, durationMs: 1 });
    expect(plan?.operation).toBe('Nested Loops');
    expect(plan?.details).toEqual(['Inner Join', 'OUTER REFERENCES']);
    expect(plan?.children[0]).toMatchObject({ operation: 'Index Seek', relation: '[shop].[dbo].[orders].[PK_orders] AS [o]', estimatedRows: 1 });
  });

  it('builds the tree of a SQLite EXPLAIN QUERY PLAN from id and parent', () => {
    const rows = [
      [2, 0, 0, 'SCAN o'],
      [5, 0, 0, 'SEARCH c USING INTEGER PRIMARY KEY (rowid=?)'],
      [9, 0, 0, 'USE TEMP B-TREE FOR ORDER BY'],
    ];
    const plan = readQueryPlan({ columns: ['id', 'parent', 'notused', 'detail'], rows, truncated: false, durationMs: 1 });
    expect(plan?.operation).toBe('QUERY PLAN');
    expect(plan?.totalCost).toBeUndefined();
    expect(plan?.children.map((step) => [step.operation, step.relation])).toEqual([['SCAN', 'o'], ['SEARCH', 'c'], ['USE TEMP B-TREE FOR ORDER BY', undefined]]);
    expect(plan?.children[1].details).toEqual(['USING INTEGER PRIMARY KEY (rowid=?)']);
  });

  it('nests SQLite steps under their parent and keeps a single root as is', () => {
    const rows = [[1, 0, 0, 'CO-ROUTINE sub'], [3, 1, 0, 'SCAN orders']];
    const plan = readQueryPlan({ columns: ['id', 'parent', 'notused', 'detail'], rows, truncated: false, durationMs: 1 });
    expect(plan?.operation).toBe('CO-ROUTINE sub');
    expect(plan?.children[0]).toMatchObject({ operation: 'SCAN', relation: 'orders' });
  });

  it('gives nothing for results that are not a plan it can read', () => {
    expect(readQueryPlan({ columns: ['QUERY PLAN'], rows: [['• scan'], ['  table: orders@primary']], truncated: false, durationMs: 1 })).toBeUndefined();
    expect(readQueryPlan({ columns: ['id'], rows: [[1]], truncated: false, durationMs: 1 })).toBeUndefined();
  });
});
