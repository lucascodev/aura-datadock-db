import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildBrowsePage } from '../../src/application/editing/browsing/buildBrowsePage';
import { buildBrowseSelect } from '../../src/application/editing/browsing/buildBrowseSelect';
import type { ConnectionTarget } from '../../src/domain/connection/model/ConnectionTarget';
import type { RowBatch } from '../../src/domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../src/domain/database/ports/DatabaseAdapter';
import type { TableDefinition } from '../../src/domain/schema/model/TableDefinition';
import { createAdapter } from '../../src/infrastructure/database/factory/createAdapter';
import { TEST_ADAPTER_CONTEXT } from '../fixtures/testAdapterContext';

const port = process.env.DATADOCK_TEST_BIGQUERY_PORT;
// The project of docker-compose.test.yml.
const PROJECT = 'datadock-test';
const API = `http://127.0.0.1:${port}/bigquery/v2/projects/${PROJECT}`;

const target: ConnectionTarget = {
  id: 'bigquery-test',
  key: 'docker:bigquery-test',
  name: 'bigquery-test',
  detail: 'bigquery',
  source: 'docker',
  kind: 'bigquery',
  host: '127.0.0.1',
  port: Number(port),
  user: '',
  password: '',
  database: PROJECT,
  credentialSource: 'container-env',
  isRemote: false,
  isReadOnly: false,
  tls: { mode: 'off' },
};

async function post(path: string, body: unknown): Promise<void> {
  const response = await fetch(`${API}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!response.ok) {
    throw new Error(`${path}: ${await response.text()}`);
  }
}

// The emulator handles DDL poorly, so the dataset and tables are created through the API, as the console would.
async function seed(): Promise<void> {
  await fetch(`${API}/datasets/shop?deleteContents=true`, { method: 'DELETE' });
  await post('/datasets', { datasetReference: { projectId: PROJECT, datasetId: 'shop' } });
  await post('/datasets/shop/tables', {
    tableReference: { projectId: PROJECT, datasetId: 'shop', tableId: 'customers' },
    schema: { fields: [{ name: 'id', type: 'INT64', mode: 'REQUIRED' }, { name: 'name', type: 'STRING' }] },
    tableConstraints: { primaryKey: { columns: ['id'] } },
  });
  await post('/datasets/shop/tables', {
    tableReference: { projectId: PROJECT, datasetId: 'shop', tableId: 'orders' },
    schema: { fields: [
      { name: 'id', type: 'INT64', mode: 'REQUIRED' },
      { name: 'customer_id', type: 'INT64' },
      { name: 'status', type: 'STRING' },
      { name: 'total', type: 'NUMERIC' },
      { name: 'big', type: 'INT64' },
      { name: 'placed', type: 'TIMESTAMP' },
      { name: 'tags', type: 'STRING', mode: 'REPEATED' },
      { name: 'address', type: 'RECORD', fields: [{ name: 'city', type: 'STRING' }] },
    ] },
    tableConstraints: { primaryKey: { columns: ['id'] }, foreignKeys: [{ name: 'orders_customer', referencedTable: { projectId: PROJECT, datasetId: 'shop', tableId: 'customers' }, columnReferences: [{ referencingColumn: 'customer_id', referencedColumn: 'id' }] }] },
  });
  await post('/datasets/shop/tables/customers/insertAll', { rows: [1, 2].map((id) => ({ json: { id, name: `Customer ${id}` } })) });
  await post('/datasets/shop/tables/orders/insertAll', {
    rows: Array.from({ length: 30 }, (_, index) => ({
      json: { id: index + 1, customer_id: index < 2 ? 1 : 2, status: (index + 1) % 3 === 0 ? 'paid' : 'open', total: `${index + 1}.5`, big: '9007199254740993', placed: '2026-01-02T03:04:05Z', tags: ['a', 'b'], address: { city: 'Recife' } },
    })),
  });
}

describe.skipIf(!port)('bigquery against the emulator', () => {
  let adapter: DatabaseAdapter;
  let orders: TableDefinition;

  beforeAll(async () => {
    await seed();
    adapter = createAdapter(target, TEST_ADAPTER_CONTEXT);
    await adapter.connect();
    const found = (await adapter.readSchema('shop')).tables.find((table) => table.name === 'orders');
    if (!found) {
      throw new Error('orders not found');
    }
    orders = found;
  }, 60_000);

  afterAll(async () => {
    await adapter?.dispose();
  });

  it('lists the project, its datasets and tables, with columns, keys and references', async () => {
    expect(await adapter.listDatabases()).toEqual([PROJECT]);
    expect(await adapter.listNamespaces()).toContain('shop');
    expect((await adapter.listTables('shop')).map((table) => table.name).sort()).toEqual(['customers', 'orders']);
    expect(orders.primaryKey).toEqual(['id']);
    expect(orders.columns.map((column) => [column.name, column.dataType])).toEqual([
      ['id', 'INT64'], ['customer_id', 'INT64'], ['status', 'STRING'], ['total', 'NUMERIC'], ['big', 'INT64'], ['placed', 'TIMESTAMP'], ['tags', 'ARRAY<STRING>'], ['address', 'STRUCT'],
    ]);
    expect(orders.columns[0].nullable).toBe(false);
    expect(orders.foreignKeys).toEqual([{ name: 'orders_customer', columns: ['customer_id'], referencedNamespace: 'shop', referencedTable: 'customers', referencedColumns: ['id'] }]);
  });

  it('keeps every value readable, with its GoogleSQL type', async () => {
    const result = await adapter.runQuery('SELECT big, total, placed, tags, address FROM shop.orders WHERE id = 1', 10);
    expect(result.columnTypes).toEqual(['INT64', 'NUMERIC', 'TIMESTAMP', 'ARRAY<STRING>', 'STRUCT']);
    expect(result.rows).toEqual([['9007199254740993', '1.5', '2026-01-02T03:04:05.000Z', '["a","b"]', '{"city":"Recife"}']]);
  });

  it('pages, sorts and filters the table screen with values cast to their column type', async () => {
    const page = buildBrowsePage(orders, 'bigquery', { offset: 2, limit: 3, filters: [{ column: 'customer_id', operator: 'equals', value: '2' }], sort: { column: 'id', isDescending: true } });
    expect(page.page.sql).toContain('CAST(? AS INT64)');
    expect((await adapter.queryPage(page.page)).rows.map((row) => row[0])).toEqual([28, 27, 26]);
    expect((await adapter.queryPage(page.count)).rows).toEqual([[28]]);
  });

  it('stops at the row limit, streams every row and points at a syntax error', async () => {
    const limited = await adapter.runQuery('SELECT id FROM shop.orders', 10);
    expect(limited.rows).toHaveLength(10);
    expect(limited.truncated).toBe(true);
    const batches: RowBatch[] = [];
    for await (const batch of adapter.streamRows(buildBrowseSelect(orders, 'bigquery', { filters: [] }), 7)) {
      batches.push(batch);
    }
    expect(batches.flatMap((batch) => batch.rows)).toHaveLength(30);
    await expect(adapter.runQuery('SELECT * FROM FROM shop.orders', 10)).rejects.toThrow();
  });

  it('checks a statement with a dry run', async () => {
    const plan = await adapter.explain('SELECT COUNT(*) FROM shop.orders', 10);
    expect(plan.columns).toEqual(['Item', 'Value']);
    expect(plan.rows.map((row) => row[0])).toEqual(['Statement type', 'Bytes it would read', 'Served from the cache']);
  });
});
