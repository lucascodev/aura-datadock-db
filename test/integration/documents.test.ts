import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TEST_ADAPTER_CONTEXT } from '../fixtures/testAdapterContext';
import { buildBrowsePage } from '../../src/application/editing/browsing/buildBrowsePage';
import { buildBrowseSelect } from '../../src/application/editing/browsing/buildBrowseSelect';
import { buildRowChangeStatements } from '../../src/application/editing/rows/buildRowChangeStatements';
import type { RowChange } from '../../src/application/editing/model/RowChange';
import type { TablePageRequest } from '../../src/application/editing/model/tableFilters';
import type { ConnectionTarget } from '../../src/domain/connection/model/ConnectionTarget';
import type { RowBatch } from '../../src/domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../src/domain/database/ports/DatabaseAdapter';
import type { NamespaceSchema } from '../../src/domain/schema/model/NamespaceSchema';
import type { TableDefinition } from '../../src/domain/schema/model/TableDefinition';
import { createAdapter } from '../../src/infrastructure/database/factory/createAdapter';

const port = process.env.DATADOCK_TEST_MONGODB_PORT;

const target: ConnectionTarget = {
  id: 'mongodb-shop',
  key: 'docker:mongodb-test',
  name: 'mongodb-test',
  detail: 'mongo:8',
  source: 'docker',
  kind: 'mongodb',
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

describe.skipIf(!port)('MongoDB against a real server', () => {
  let adapter: DatabaseAdapter;
  let schema: NamespaceSchema;

  const collection = (name: string): TableDefinition => {
    const found = schema.tables.find((table) => table.name === name);
    if (!found) {
      throw new Error(`Collection ${name} not found`);
    }
    return found;
  };

  const page = async (name: string, request: Partial<TablePageRequest> = {}) => {
    const query = buildBrowsePage(collection(name), 'mongodb', { offset: 0, limit: 50, filters: [], ...request });
    const [rows, count] = await Promise.all([adapter.queryPage(query.page), adapter.queryPage(query.count)]);
    return { rows: rows.rows, columns: rows.columns, total: Number(count.rows[0][0]) };
  };

  beforeAll(async () => {
    adapter = createAdapter(target, TEST_ADAPTER_CONTEXT);
    await adapter.connect();
    schema = await adapter.readSchema('shop');
  });

  afterAll(async () => {
    await adapter.dispose();
  });

  describe('browsing', () => {
    it('lists the databases of users, without the system ones', async () => {
      const databases = await adapter.listDatabases();
      expect(databases).toContain('shop');
      expect(databases).not.toContain('admin');
    });

    it('lists collections and views as tables of the database', async () => {
      const tables = await adapter.listTables('shop');
      expect(tables.map(({ name, kind }) => ({ name, kind }))).toEqual([
        { name: 'customers', kind: 'table' },
        { name: 'orders', kind: 'table' },
        { name: 'paid_orders', kind: 'view' },
        { name: 'products', kind: 'table' },
      ]);
    });
  });

  describe('inferred schema', () => {
    it('reads the fields of a sample, with _id first and as the key', () => {
      const columns = collection('customers').columns.map(({ name, dataType, nullable, isPrimaryKey }) => ({ name, dataType, nullable, isPrimaryKey }));
      expect(columns).toEqual([
        { name: '_id', dataType: 'objectId', nullable: false, isPrimaryKey: true },
        { name: 'name', dataType: 'string', nullable: false, isPrimaryKey: false },
        { name: 'email', dataType: 'string', nullable: false, isPrimaryKey: false },
        { name: 'referred_by', dataType: 'objectId', nullable: true, isPrimaryKey: false },
        { name: 'created_at', dataType: 'date', nullable: false, isPrimaryKey: false },
        { name: 'vip', dataType: 'bool', nullable: true, isPrimaryKey: false },
      ]);
      expect(collection('customers').primaryKey).toEqual(['_id']);
    });

    it('names embedded documents, arrays and binary values like MongoDB does', () => {
      expect(collection('orders').columns.find((column) => column.name === 'items')?.dataType).toBe('array');
      expect(collection('orders').columns.find((column) => column.name === '_id')?.dataType).toBe('int');
      expect(collection('products').columns.find((column) => column.name === 'image')).toMatchObject({ dataType: 'binData', nullable: true });
    });

    it('reads indexes and the pipeline of a view', () => {
      expect(collection('orders').indexes.find((index) => index.name === 'orders_status_idx')).toMatchObject({ columns: ['status'], isUnique: false });
      expect(collection('customers').indexes.find((index) => index.name === 'customers_email_key')).toMatchObject({ columns: ['email'], isUnique: true });
      expect(collection('paid_orders').viewDefinition).toContain('$match');
    });
  });

  describe('table screen', () => {
    it('pages a collection with its total, in the order of _id', async () => {
      const result = await page('orders', { limit: 2, offset: 1 });
      expect(result.total).toBe(4);
      expect(result.rows.map((row) => row[0])).toEqual([2, 3]);
    });

    it('filters with the screen operators, typing values like the column', async () => {
      expect((await page('orders', { filters: [{ column: 'status', operator: 'equals', value: 'paid' }] })).total).toBe(2);
      expect((await page('customers', { filters: [{ column: '_id', operator: 'equals', value: '665f00000000000000000002' }] })).rows.map((row) => row[1])).toEqual(['Bruno Lima']);
      expect((await page('customers', { filters: [{ column: 'created_at', operator: 'greaterThan', value: '2024-01-03' }] })).total).toBe(2);
      expect((await page('customers', { filters: [{ column: 'name', operator: 'contains', value: 'MENDES' }] })).total).toBe(1);
      expect((await page('customers', { filters: [{ column: 'vip', operator: 'isNull', value: '' }] })).total).toBe(2);
    });

    it('takes a filter document typed by hand and sorts by any field', async () => {
      expect((await page('orders', { whereExpression: '{"status": "canceled"}' })).rows.map((row) => row[0])).toEqual([4]);
      const sorted = await page('orders', { sort: { column: 'total', isDescending: true } });
      expect(sorted.rows.map((row) => row[0])).toEqual([3, 1, 2, 4]);
    });

    it('shows values the grid, charts and exports understand', async () => {
      const { rows, columns } = await page('customers', { limit: 1 });
      const row = Object.fromEntries(columns.map((column, index) => [column, rows[0][index]]));
      expect(row).toMatchObject({ _id: '665f00000000000000000001', created_at: '2024-01-02T03:04:05.000Z', referred_by: null });
      const product = (await page('products', { limit: 1 })).rows[0];
      expect(Buffer.isBuffer(product[4])).toBe(true);
      expect(JSON.parse(String((await page('orders', { limit: 1 })).rows[0][4]))).toEqual([{ sku: 'KB-01', quantity: 1 }]);
    });
  });

  describe('export', () => {
    it('streams every document of a selection in batches', async () => {
      const batches: RowBatch[] = [];
      for await (const batch of adapter.streamRows(buildBrowseSelect(collection('orders'), 'mongodb', { filters: [] }), 3)) {
        batches.push(batch);
      }
      expect(batches.map((batch) => batch.rows.length)).toEqual([3, 1]);
      expect(batches[0].columns).toEqual(['_id', 'customer_id', 'total', 'status', 'items']);
    });
  });

  describe('mongosh queries', () => {
    it('runs find with chained calls and stops at the row limit', async () => {
      const result = await adapter.runQuery("db.orders.find({}, { status: 1 }).sort({ _id: -1 })", 3);
      expect(result.columns).toEqual(['_id', 'status']);
      expect(result.rows).toEqual([[4, 'canceled'], [3, 'paid'], [2, 'pending']]);
      expect(result.truncated).toBe(true);
    });

    it('takes ObjectId and ISODate in filters', async () => {
      const byId = await adapter.runQuery('db.customers.find({ _id: ObjectId("665f00000000000000000002") }, { name: 1, _id: 0 })', 10);
      expect(byId.rows).toEqual([['Bruno Lima']]);
      const byDate = await adapter.runQuery('db.customers.countDocuments({ created_at: { $gte: ISODate("2024-01-03T00:00:00Z") } })', 10);
      expect(byDate.rows).toEqual([[2]]);
    });

    it('runs aggregate and distinct', async () => {
      const totals = await adapter.runQuery('db.orders.aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$total" } } }])', 10);
      expect(totals.rows).toEqual([[null, 381]]);
      const statuses = await adapter.runQuery('db.orders.distinct("status")', 10);
      expect(statuses.rows.map((row) => row[0]).sort()).toEqual(['canceled', 'paid', 'pending']);
    });

    it('writes and reports the documents it changed', async () => {
      expect((await adapter.runQuery("db.audit.insertMany([{ entry: 'a' }, { entry: 'b' }])", 10)).affectedRows).toBe(2);
      expect((await adapter.runQuery("db.audit.updateMany({ entry: 'a' }, { $set: { seen: true } })", 10)).affectedRows).toBe(1);
      expect((await adapter.runQuery("db.audit.deleteMany({ entry: { $in: ['a', 'b'] } })", 10)).affectedRows).toBe(2);
      await adapter.runQuery('db.audit.drop()', 10);
    });

    it('explains a find without running it', async () => {
      const plan = await adapter.explain('db.orders.find({ status: "paid" })', 10);
      expect(plan.columns).toEqual(['plan']);
      expect(String(plan.rows[0][0])).toContain('winningPlan');
    });

    it('fails on text it cannot read, and stays usable', async () => {
      await expect(adapter.runQuery('db.orders.find({', 10)).rejects.toThrow(/ends too early/);
      expect((await adapter.runQuery('db.orders.countDocuments()', 10)).rows).toEqual([[4]]);
    });

    it('stops a slow query', async () => {
      const startedAt = Date.now();
      const running = adapter.runQuery('db.orders.find({ $where: "sleep(30000) || true" })', 10).then(
        () => 'finished',
        () => 'failed',
      );
      await new Promise((resolve) => setTimeout(resolve, 400));
      await adapter.cancelRunningQuery();
      await running;
      expect(Date.now() - startedAt).toBeLessThan(10_000);
      expect((await adapter.runQuery('db.orders.countDocuments()', 10)).rows).toEqual([[4]]);
    });
  });

  describe('editing documents', () => {
    let editing: TableDefinition;
    const apply = (changes: readonly RowChange[]) => adapter.applyStatements(buildRowChangeStatements(editing, 'mongodb', false, changes));
    const read = async (filter: string) => (await adapter.runQuery(`db.editing_test.find(${filter}, { _id: 0 })`, 10)).rows;

    beforeAll(async () => {
      await adapter.runQuery(`db.editing_test.insertMany([{ _id: ObjectId("665f00000000000000000a01"), name: "one", score: 1, tags: ["x"] }, { _id: ObjectId("665f00000000000000000a02"), name: "two", score: 2.5, tags: [] }])`, 10);
      editing = (await adapter.readSchema('shop')).tables.find((table) => table.name === 'editing_test') as TableDefinition;
    });

    afterAll(async () => {
      await adapter.runQuery('db.editing_test.drop()', 10);
    });

    it('updates fields by _id, keeping the type of each field', async () => {
      await apply([{ type: 'update', key: { _id: '665f00000000000000000a01' }, values: { score: '7', tags: '["x", "y"]' } }]);
      const [row] = await adapter.runQuery('db.editing_test.find({ score: { $type: "number" }, tags: "y" }, { name: 1, score: 1, _id: 0 })', 10).then((result) => result.rows);
      expect(row).toEqual(['one', 7]);
    });

    it('inserts a document and lets MongoDB generate its _id', async () => {
      expect(await apply([{ type: 'insert', id: 'new', values: { _id: null, name: 'three', score: '3' } }])).toBe(1);
      expect(await read('{ name: "three" }')).toEqual([['three', 3]]);
    });

    it('deletes by ObjectId and refuses a document that is already gone', async () => {
      expect(await apply([{ type: 'delete', key: { _id: '665f00000000000000000a02' } }])).toBe(1);
      await expect(apply([{ type: 'update', key: { _id: '665f00000000000000000a02' }, values: { name: 'ghost' } }])).rejects.toThrow(/Nothing was saved/);
      expect(await read('{ name: "two" }')).toEqual([]);
    });

    it('refuses changes on a read-only connection', () => {
      expect(() => buildRowChangeStatements(editing, 'mongodb', true, [{ type: 'delete', key: { _id: '665f00000000000000000a01' } }])).toThrow(/read-only/);
    });
  });

  describe('protection', () => {
    it('has no read-only session to turn on, and cancelling while idle does nothing', async () => {
      await expect(adapter.enforceReadOnly()).resolves.toBeUndefined();
      await expect(adapter.cancelRunningQuery()).resolves.toBeUndefined();
    });
  });
});
