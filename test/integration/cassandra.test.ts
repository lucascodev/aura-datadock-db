import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildTablePageQuery } from '../../src/application/editing/tableQuery/buildTablePageQuery';
import type { ConnectionTarget } from '../../src/domain/connection/model/ConnectionTarget';
import type { RowBatch } from '../../src/domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../src/domain/database/ports/DatabaseAdapter';
import type { DriverId } from '../../src/domain/driver/model/DriverId';
import type { TableDefinition } from '../../src/domain/schema/model/TableDefinition';
import { createAdapter } from '../../src/infrastructure/database/factory/createAdapter';
import { TEST_ADAPTER_CONTEXT } from '../fixtures/testAdapterContext';

const engines: readonly { kind: DriverId; port?: string; version: RegExp }[] = [
  { kind: 'cassandra', port: process.env.DATADOCK_TEST_CASSANDRA_PORT, version: /^5\.0\./ },
  { kind: 'scylladb', port: process.env.DATADOCK_TEST_SCYLLADB_PORT, version: /^20\d\d\./ },
];

function toTarget(kind: DriverId, port: string): ConnectionTarget {
  return {
    id: `${kind}-test`,
    key: `docker:${kind}-test`,
    name: `${kind}-test`,
    detail: kind,
    source: 'docker',
    kind,
    host: '127.0.0.1',
    port: Number(port),
    user: '',
    credentialSource: 'container-env',
    isRemote: false,
    isReadOnly: false,
    tls: { mode: 'off' },
  };
}

describe.each(engines)('$kind against a real server', ({ kind, port, version }) => {
  let adapter: DatabaseAdapter;
  let orders: TableDefinition;

  beforeAll(async () => {
    if (!port) {
      return;
    }
    adapter = createAdapter(toTarget(kind, port), TEST_ADAPTER_CONTEXT);
    await adapter.connect();
    await adapter.runQuery("CREATE KEYSPACE IF NOT EXISTS shop WITH replication = {'class': 'NetworkTopologyStrategy', 'replication_factor': 1}", 10);
    await adapter.runQuery('DROP TABLE IF EXISTS shop.orders', 10);
    await adapter.runQuery(
      'CREATE TABLE shop.orders (customer_id int, id int, status text, total decimal, placed timestamp, tags set<text>, photo blob, big bigint, PRIMARY KEY ((customer_id), id))',
      10,
    );
    await adapter.runQuery('CREATE INDEX IF NOT EXISTS orders_status ON shop.orders (status)', 10);
    for (let id = 1; id <= 30; id++) {
      const status = id % 3 === 0 ? 'paid' : 'open';
      await adapter.runQuery(`INSERT INTO shop.orders (customer_id, id, status, total, placed, tags, photo, big) VALUES (${id <= 2 ? 1 : 2}, ${id}, '${status}', ${id}.5, '2026-01-02T03:04:05Z', {'a', 'b'}, 0xdead, 9007199254740993)`, 10);
    }
    const found = (await adapter.readSchema('shop')).tables.find((table) => table.name === 'orders');
    if (!found) {
      throw new Error('orders not found');
    }
    orders = found;
  }, 180_000);

  afterAll(async () => {
    await adapter?.dispose();
  });

  it.skipIf(!port)('lists keyspaces and reads the partition and clustering keys and secondary indexes', async () => {
    expect(await adapter.listNamespaces()).toContain('shop');
    expect(orders.primaryKey).toEqual(['customer_id', 'id']);
    expect(orders.columns.slice(0, 2).map((column) => column.name)).toEqual(['customer_id', 'id']);
    expect(orders.columns.find((column) => column.name === 'tags')?.dataType).toBe('set<text>');
    expect(orders.indexes.map((index) => index.columns)).toEqual([['status']]);
  });

  it.skipIf(!port)('keeps every value readable, with its CQL type', async () => {
    const result = await adapter.runQuery('SELECT big, total, placed, tags, photo FROM shop.orders WHERE customer_id = 1 AND id = 1', 10);
    expect(result.columnTypes).toEqual(['bigint', 'decimal', 'timestamp', 'set<text>', 'blob']);
    const [row] = result.rows;
    expect(row.slice(0, 4)).toEqual(['9007199254740993', '1.5', '2026-01-02T03:04:05.000Z', ['a', 'b']]);
    expect(Buffer.isBuffer(row[4]) ? row[4].toString('hex') : row[4]).toBe('dead');
  });

  it.skipIf(!port)('pages without OFFSET and filters with typed values and ALLOW FILTERING', async () => {
    const byCustomer = buildTablePageQuery(orders, kind, { offset: 1, limit: 1, filters: [{ column: 'customer_id', operator: 'equals', value: '1' }] });
    expect(byCustomer.page.sql).not.toContain('OFFSET');
    expect((await adapter.queryPage(byCustomer.page)).rows.map((row) => row[1])).toEqual([2]);
    const paid = buildTablePageQuery(orders, kind, { offset: 0, limit: 50, filters: [{ column: 'status', operator: 'equals', value: 'paid' }] });
    expect((await adapter.queryPage(paid.page)).rows).toHaveLength(10);
    expect((await adapter.queryPage(paid.count)).rows[0][0]).toBe(10);
  });

  it.skipIf(!port)('saves with lightweight transactions, refusing a row that is gone or already there', async () => {
    const update = { sql: 'UPDATE "shop"."orders" SET "status" = ? WHERE "customer_id" = ? AND "id" = ?', preview: '', expectedRows: 1 };
    expect(await adapter.applyStatements([{ ...update, params: ['sent', '1', '1'] }])).toBe(1);
    await expect(adapter.applyStatements([{ ...update, params: ['sent', '9', '99'] }])).rejects.toThrow('Nothing was saved');
    const insert = { sql: 'INSERT INTO "shop"."orders" ("customer_id", "id", "status") VALUES (?, ?, ?)', preview: '', expectedRows: 1 };
    await expect(adapter.applyStatements([{ ...insert, params: ['1', '1', 'dup'] }])).rejects.toThrow('Nothing was saved');
    expect((await adapter.runQuery('SELECT status FROM shop.orders WHERE customer_id = 1 AND id = 1', 10)).rows).toEqual([['sent']]);
  });

  it.skipIf(!port)('stops at the row limit and streams every row for an export', async () => {
    const limited = await adapter.runQuery('SELECT id FROM shop.orders', 10);
    expect(limited.rows).toHaveLength(10);
    expect(limited.truncated).toBe(true);
    const batches: RowBatch[] = [];
    for await (const batch of adapter.streamRows({ sql: 'SELECT id FROM shop.orders', params: [], preview: '' }, 7)) {
      batches.push(batch);
    }
    expect(batches.flatMap((batch) => batch.rows)).toHaveLength(30);
  });

  it.skipIf(!port)('points at a syntax error, says it has no plan, and reads the version', async () => {
    await expect(adapter.runQuery('SELECT * FROM FROM shop.orders', 10)).rejects.toMatchObject({ position: expect.any(Number) });
    await expect(adapter.explain('SELECT * FROM shop.orders', 10)).rejects.toThrow('cannot show the plan of a query here');
    expect(await adapter.readServerVersion?.()).toMatch(version);
  });
});
