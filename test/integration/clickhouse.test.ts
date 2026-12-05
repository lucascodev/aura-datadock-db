import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TEST_ADAPTER_CONTEXT } from '../fixtures/testAdapterContext';
import { buildTablePageQuery } from '../../src/application/editing/tableQuery/buildTablePageQuery';
import type { ConnectionTarget } from '../../src/domain/connection/model/ConnectionTarget';
import type { RowBatch } from '../../src/domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../src/domain/database/ports/DatabaseAdapter';
import type { TableDefinition } from '../../src/domain/schema/model/TableDefinition';
import { createAdapter } from '../../src/infrastructure/database/factory/createAdapter';

const port = process.env.DATADOCK_TEST_CLICKHOUSE_PORT;

const target: ConnectionTarget = {
  id: 'clickhouse-shop',
  key: 'docker:clickhouse-test',
  name: 'clickhouse-test',
  detail: 'clickhouse/clickhouse-server',
  source: 'docker',
  kind: 'clickhouse',
  host: '127.0.0.1',
  port: Number(port),
  user: 'datadock',
  password: 'datadock',
  database: 'shop',
  credentialSource: 'container-env',
  isRemote: false,
  isReadOnly: false,
  tls: { mode: 'off' },
};

async function open(): Promise<DatabaseAdapter> {
  const adapter = createAdapter(target, TEST_ADAPTER_CONTEXT);
  await adapter.connect();
  return adapter;
}

describe.skipIf(!port)('ClickHouse against a real server', () => {
  let adapter: DatabaseAdapter;
  let orders: TableDefinition;

  beforeAll(async () => {
    adapter = await open();
    await adapter.runQuery('DROP TABLE IF EXISTS shop.orders', 10);
    await adapter.runQuery(
      `CREATE TABLE shop.orders (
        id UInt64, status LowCardinality(String), total Decimal(10, 2), note Nullable(String),
        created DateTime DEFAULT now(), doubled UInt64 MATERIALIZED id * 2
      ) ENGINE = MergeTree ORDER BY id`,
      10,
    );
    const schema = await adapter.readSchema('shop');
    const found = schema.tables.find((table) => table.name === 'orders');
    if (!found) {
      throw new Error('orders not found');
    }
    orders = found;
  });

  afterAll(async () => {
    await adapter.runQuery('DROP TABLE IF EXISTS shop.orders', 10);
    await adapter.dispose();
  });

  it('lists databases as namespaces, leaving out the system ones', async () => {
    const namespaces = await adapter.listNamespaces();
    expect(namespaces).toEqual(expect.arrayContaining(['default', 'shop']));
    expect(namespaces).not.toContain('system');
  });

  it('reads columns with their sorting key, defaults and computed columns', () => {
    expect(orders.primaryKey).toEqual(['id']);
    const byName = Object.fromEntries(orders.columns.map((column) => [column.name, column]));
    expect(byName.note).toMatchObject({ dataType: 'Nullable(String)', nullable: true });
    expect(byName.created).toMatchObject({ defaultValue: 'now()', isComputed: false });
    expect(byName.doubled).toMatchObject({ isComputed: true, generationClause: 'MATERIALIZED id * 2' });
  });

  it('counts the rows an INSERT writes', async () => {
    const result = await adapter.runQuery("INSERT INTO shop.orders (id, status, total, note) VALUES (1, 'paid', 12.5, NULL), (2, 'open', 99.99, 'gift'), (3, 'paid', 0, NULL)", 10);
    expect(result.affectedRows).toBe(3);
  });

  it('keeps 64-bit integers and decimals as text, with their types', async () => {
    const result = await adapter.runQuery('SELECT toUInt64(18446744073709551615) AS big, toDecimal64(12.5, 2) AS money, 7 AS small', 10);
    expect(result.columnTypes).toEqual(['UInt64', 'Decimal(18, 2)', 'UInt8']);
    expect(result.rows).toEqual([['18446744073709551615', '12.5', 7]]);
  });

  it('pages and filters the table screen with typed parameters', async () => {
    const byId = buildTablePageQuery(orders, 'clickhouse', { offset: 0, limit: 10, filters: [{ column: 'id', operator: 'equals', value: '2' }] });
    expect((await adapter.queryPage(byId.page)).rows.map((row) => row[0])).toEqual(['2']);
    const byStatus = buildTablePageQuery(orders, 'clickhouse', { offset: 0, limit: 10, filters: [{ column: 'status', operator: 'contains', value: 'PAI' }] });
    expect((await adapter.queryPage(byStatus.page)).rows).toHaveLength(2);
    const byNote = buildTablePageQuery(orders, 'clickhouse', { offset: 0, limit: 10, filters: [{ column: 'note', operator: 'equals', value: "it's \\ odd" }] });
    expect((await adapter.queryPage(byNote.page)).rows).toHaveLength(0);
  });

  it('stops at the row limit', async () => {
    const result = await adapter.runQuery('SELECT number FROM numbers(100)', 10);
    expect(result.rows).toHaveLength(10);
    expect(result.truncated).toBe(true);
  });

  it('explains a query as text', async () => {
    const plan = await adapter.explain('SELECT * FROM shop.orders WHERE id = 1', 100);
    expect(plan.columns).toEqual(['explain']);
    expect(plan.rows.length).toBeGreaterThan(0);
  });

  it('points at the position of a syntax error', async () => {
    await expect(adapter.runQuery('SELECT 1 FROM FROM shop.orders', 10)).rejects.toMatchObject({ position: expect.any(Number) });
  });

  it('streams every row for an export, in batches', async () => {
    const batches: RowBatch[] = [];
    for await (const batch of adapter.streamRows({ sql: 'SELECT number FROM numbers(25)', params: [], preview: '' }, 10)) {
      batches.push(batch);
    }
    expect(batches[0].columns).toEqual(['number']);
    expect(batches.flatMap((batch) => batch.rows)).toHaveLength(25);
  });

  it('cancels a running query', async () => {
    const canceled = expect(adapter.runQuery('SELECT count() FROM numbers_mt(1000000000000)', 10)).rejects.toThrow('The query was canceled.');
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    await adapter.cancelRunningQuery();
    await canceled;
    expect((await adapter.runQuery('SELECT 1 AS one', 10)).rows).toEqual([[1]]);
  });

  it('refuses writes on a read-only connection, enforced by ClickHouse', async () => {
    const readOnly = await open();
    try {
      await readOnly.enforceReadOnly();
      expect((await readOnly.runQuery('SELECT count() FROM shop.orders', 10)).rows).toEqual([['3']]);
      await expect(readOnly.runQuery("INSERT INTO shop.orders (id, status, total) VALUES (9, 'x', 1)", 10)).rejects.toThrow(/readonly/i);
    } finally {
      await readOnly.dispose();
    }
  });

  it('reads the version of the server', async () => {
    expect(await adapter.readServerVersion?.()).toMatch(/^\d+\.\d+/);
  });
});
