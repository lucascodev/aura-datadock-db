import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DriverPackages } from '../../src/application/driverPackages/loading/DriverPackages';
import { buildTablePageQuery } from '../../src/application/editing/tableQuery/buildTablePageQuery';
import type { ConnectionTarget } from '../../src/domain/connection/model/ConnectionTarget';
import type { AdapterContext } from '../../src/domain/database/model/AdapterContext';
import type { RowBatch } from '../../src/domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../src/domain/database/ports/DatabaseAdapter';
import type { TableDefinition } from '../../src/domain/schema/model/TableDefinition';
import { createAdapter } from '../../src/infrastructure/database/factory/createAdapter';
import { DEFAULT_DRIVER_REGISTRY } from '../../src/infrastructure/driverPackages/constants/defaultDriverRegistry';
import { FileDriverPackageStore } from '../../src/infrastructure/driverPackages/store/FileDriverPackageStore';

// Uses the real DuckDB driver, downloaded once from the npm registry into a folder kept between runs.
const isEnabled = process.env.DATADOCK_TEST_DRIVER_DOWNLOAD === '1';
const driversRoot = join(tmpdir(), 'datadock-test-drivers');
const workFolder = join(tmpdir(), `datadock-duckdb-${process.pid}`);
const databaseFile = join(workFolder, 'shop.duckdb');

const context: AdapterContext = {
  driverPackages: new DriverPackages(new FileDriverPackageStore({ root: driversRoot, readRegistry: () => DEFAULT_DRIVER_REGISTRY }), {
    confirm: async () => true,
    showProgress: (_info, task) => task(),
  }),
};

function toTarget(isReadOnly = false): ConnectionTarget {
  return {
    id: 'duckdb-shop',
    key: 'saved:duckdb-shop',
    name: 'shop',
    detail: databaseFile,
    source: 'saved',
    kind: 'duckdb',
    host: '',
    port: 0,
    user: '',
    database: databaseFile,
    credentialSource: 'missing',
    isRemote: false,
    isReadOnly,
    tls: { mode: 'off' },
  };
}

async function open(isReadOnly = false): Promise<DatabaseAdapter> {
  const adapter = createAdapter(toTarget(isReadOnly), context);
  await adapter.connect();
  return adapter;
}

describe.skipIf(!isEnabled)('DuckDB with the driver downloaded on first use', () => {
  let adapter: DatabaseAdapter;
  let orders: TableDefinition;

  beforeAll(async () => {
    mkdirSync(workFolder, { recursive: true });
    adapter = await open();
    await adapter.runQuery('CREATE TABLE customers (id INTEGER PRIMARY KEY, name VARCHAR NOT NULL)', 10);
    await adapter.runQuery(
      'CREATE TABLE orders (id BIGINT PRIMARY KEY, customer_id INTEGER REFERENCES customers (id), status VARCHAR, total DECIMAL(10, 2), placed DATE DEFAULT current_date, photo BLOB)',
      10,
    );
    await adapter.runQuery("CREATE VIEW paid AS SELECT * FROM orders WHERE status = 'paid'", 10);
    await adapter.runQuery("INSERT INTO customers VALUES (1, 'Ana'), (2, 'Bia')", 10);
    const schema = await adapter.readSchema('main');
    const found = schema.tables.find((table) => table.name === 'orders');
    if (!found) {
      throw new Error('orders not found');
    }
    orders = found;
  }, 300_000);

  afterAll(async () => {
    await adapter?.dispose();
    rmSync(workFolder, { recursive: true, force: true });
  });

  it('reads tables, views, keys and defaults from the catalog', async () => {
    expect(await adapter.listNamespaces()).toEqual(['main']);
    expect(orders.primaryKey).toEqual(['id']);
    expect(orders.foreignKeys).toMatchObject([{ columns: ['customer_id'], referencedTable: 'customers', referencedColumns: ['id'] }]);
    expect(orders.columns.find((column) => column.name === 'placed')?.defaultValue).toBe('current_date');
    const schema = await adapter.readSchema('main');
    expect(schema.tables.find((table) => table.name === 'paid')?.kind).toBe('view');
  });

  it('counts the rows a write changes and keeps every value readable', async () => {
    const insert = await adapter.runQuery("INSERT INTO orders VALUES (1, 1, 'paid', 12.5, DATE '2026-01-02', '\\xDE\\xAD'::BLOB), (2, 2, 'open', 99.99, DATE '2026-01-03', NULL)", 10);
    expect(insert).toMatchObject({ affectedRows: 2, columns: [] });
    const result = await adapter.runQuery('SELECT id, total, placed, photo, 170141183460469231731687303715884105727::HUGEINT AS huge FROM orders WHERE id = 1', 10);
    expect(result.columnTypes).toEqual(['BIGINT', 'DECIMAL(10,2)', 'DATE', 'BLOB', 'HUGEINT']);
    const [row] = result.rows;
    expect(row.slice(0, 3)).toEqual([1, '12.50', '2026-01-02']);
    expect(Buffer.isBuffer(row[3]) ? row[3].toString('hex') : row[3]).toBe('dead');
    expect(row[4]).toBe('170141183460469231731687303715884105727');
  });

  it('pages and filters the table screen, casting a value to the type of its column', async () => {
    const byId = buildTablePageQuery(orders, 'duckdb', { offset: 0, limit: 10, filters: [{ column: 'id', operator: 'equals', value: '2' }] });
    expect((await adapter.queryPage(byId.page)).rows.map((row) => row[2])).toEqual(['open']);
    const byStatus = buildTablePageQuery(orders, 'duckdb', { offset: 0, limit: 10, filters: [{ column: 'status', operator: 'contains', value: 'PAI' }] });
    expect((await adapter.queryPage(byStatus.page)).rows).toHaveLength(1);
  });

  it('saves in one transaction and rolls back when a row changed meanwhile', async () => {
    const update = { sql: 'UPDATE orders SET status = $1 WHERE id = CAST($2 AS BIGINT)', preview: '', expectedRows: 1 };
    await expect(adapter.applyStatements([{ ...update, params: ['sent', '1'] }, { ...update, params: ['sent', '99'] }])).rejects.toThrow('Nothing was saved');
    expect((await adapter.runQuery('SELECT status FROM orders WHERE id = 1', 10)).rows).toEqual([['paid']]);
    expect(await adapter.applyStatements([{ ...update, params: ['sent', '1'] }])).toBe(1);
  });

  it('stops at the row limit and streams every row for an export', async () => {
    const limited = await adapter.runQuery('SELECT * FROM range(5000)', 10);
    expect(limited.rows).toHaveLength(10);
    expect(limited.truncated).toBe(true);
    const batches: RowBatch[] = [];
    for await (const batch of adapter.streamRows({ sql: 'SELECT * FROM range(5000)', params: [], preview: '' }, 1000)) {
      batches.push(batch);
    }
    expect(batches.flatMap((batch) => batch.rows)).toHaveLength(5000);
  });

  it('explains a query and points at the position of an error', async () => {
    expect((await adapter.explain('SELECT * FROM orders WHERE id = 1', 100)).rows.length).toBeGreaterThan(0);
    await expect(adapter.runQuery('SELECT 1 FROM FROM orders', 10)).rejects.toMatchObject({ position: 15 });
  });

  it('cancels a running query', async () => {
    const canceled = expect(adapter.runQuery('SELECT count(*) FROM range(1000000000) a, range(1000000) b', 10)).rejects.toThrow(/interrupt/i);
    await new Promise((resolve) => setTimeout(resolve, 500));
    await adapter.cancelRunningQuery();
    await canceled;
    expect((await adapter.runQuery('SELECT 1 AS one', 10)).rows).toEqual([[1]]);
  });

  it('shares the file between adapters and frees it when the last one closes', async () => {
    const second = await open();
    expect((await second.runQuery('SELECT count(*) FROM customers', 10)).rows).toEqual([[2]]);
    await second.dispose();
    expect((await adapter.runQuery('SELECT count(*) FROM customers', 10)).rows).toEqual([[2]]);
  });

  it('opens the file read-only when the connection is made read-only, enforced by DuckDB', async () => {
    await adapter.dispose();
    const readOnly = await open();
    try {
      await readOnly.enforceReadOnly();
      expect((await readOnly.runQuery('SELECT count(*) FROM orders', 10)).rows).toEqual([[2]]);
      await expect(readOnly.runQuery("INSERT INTO customers VALUES (3, 'Caio')", 10)).rejects.toThrow(/read-only/i);
    } finally {
      await readOnly.dispose();
    }
    rmSync(databaseFile);
    expect(existsSync(databaseFile)).toBe(false);
    adapter = await open();
  });
});
