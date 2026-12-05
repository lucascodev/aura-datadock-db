import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildBrowsePage } from '../../src/application/editing/browsing/buildBrowsePage';
import { buildBrowseSelect } from '../../src/application/editing/browsing/buildBrowseSelect';
import { buildRowChangeStatements } from '../../src/application/editing/rows/buildRowChangeStatements';
import type { ConnectionTarget } from '../../src/domain/connection/model/ConnectionTarget';
import type { TlsMode } from '../../src/domain/connection/model/ConnectionTls';
import type { RowBatch } from '../../src/domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../src/domain/database/ports/DatabaseAdapter';
import type { DriverId } from '../../src/domain/driver/model/DriverId';
import type { TableDefinition } from '../../src/domain/schema/model/TableDefinition';
import { createAdapter } from '../../src/infrastructure/database/factory/createAdapter';
import { TEST_ADAPTER_CONTEXT } from '../fixtures/testAdapterContext';

interface Engine {
  readonly kind: DriverId;
  readonly port?: string;
  readonly user: string;
  readonly password: string;
  readonly tlsMode: TlsMode;
  readonly sqlPath: string;
  readonly version: RegExp;
}

// The passwords of docker-compose.test.yml.
const engines: readonly Engine[] = [
  { kind: 'elasticsearch', port: process.env.DATADOCK_TEST_ELASTICSEARCH_PORT, user: 'elastic', password: 'Datadock2026', tlsMode: 'off', sqlPath: '/_sql?format=json', version: /^9\./ },
  { kind: 'opensearch', port: process.env.DATADOCK_TEST_OPENSEARCH_PORT, user: 'admin', password: 'Datadock-2026-search', tlsMode: 'required', sqlPath: '/_plugins/_sql', version: /^3\./ },
];

const INDEX = 'shop_orders';

function toTarget({ kind, port, user, password, tlsMode }: Engine): ConnectionTarget {
  return {
    id: `${kind}-test`,
    key: `docker:${kind}-test`,
    name: `${kind}-test`,
    detail: kind,
    source: 'docker',
    kind,
    host: '127.0.0.1',
    port: Number(port),
    user,
    password,
    credentialSource: 'container-env',
    isRemote: false,
    isReadOnly: false,
    tls: { mode: tlsMode },
  };
}

function bulkBody(): string {
  return Array.from({ length: 30 }, (_, index) => {
    const id = index + 1;
    const document = { status: id % 3 === 0 ? 'paid' : 'open', customer: `c${id <= 2 ? 1 : 2}`, total: id + 0.5, big: '9007199254740993', placed: '2026-01-02T03:04:05Z', tags: ['a', 'b'], address: { city: 'Recife' } };
    return `{"index": {"_id": "${id}"}}\n${JSON.stringify(document)}`;
  }).join('\n');
}

describe.each(engines)('$kind against a real server', (engine) => {
  let adapter: DatabaseAdapter;
  let orders: TableDefinition;
  const { kind, port } = engine;

  beforeAll(async () => {
    if (!port) {
      return;
    }
    adapter = createAdapter(toTarget(engine), TEST_ADAPTER_CONTEXT);
    await adapter.connect();
    await adapter.runQuery(`DELETE /${INDEX}?ignore_unavailable=true`, 10);
    await adapter.runQuery(
      `PUT /${INDEX}\n{"mappings": {"properties": {"status": {"type": "text", "fields": {"keyword": {"type": "keyword"}}}, "customer": {"type": "keyword"}, "total": {"type": "double"}, "big": {"type": "long"}, "placed": {"type": "date"}, "tags": {"type": "keyword"}, "address": {"properties": {"city": {"type": "keyword"}}}}}}`,
      10,
    );
    await adapter.runQuery(`POST /${INDEX}/_bulk?refresh=true\n${bulkBody()}`, 10);
    await adapter.runQuery(`POST /_aliases\n{"actions": [{"add": {"index": "${INDEX}", "alias": "${INDEX}_alias"}}]}`, 10);
    const found = (await adapter.readSchema('cluster')).tables.find((table) => table.name === INDEX);
    if (!found) {
      throw new Error(`${INDEX} not found`);
    }
    orders = found;
  }, 120_000);

  afterAll(async () => {
    await adapter?.runQuery(`DELETE /${INDEX}`, 10);
    await adapter?.dispose();
  });

  it.skipIf(!port)('lists the cluster, its indexes and aliases, and reads the mapping as columns', async () => {
    const [cluster] = await adapter.listNamespaces();
    expect(cluster).toBe('docker-cluster');
    const tables = await adapter.listTables(cluster);
    expect(tables).toContainEqual({ namespace: cluster, name: INDEX, kind: 'table' });
    expect(tables).toContainEqual({ namespace: cluster, name: `${INDEX}_alias`, kind: 'view' });
    expect(tables.some((table) => table.name.startsWith('.'))).toBe(false);
    expect(orders.primaryKey).toEqual(['_id']);
    expect(orders.columns[0]).toMatchObject({ name: '_id', isPrimaryKey: true });
    expect(orders.columns.find((column) => column.name === 'status')).toMatchObject({ dataType: 'text', exactField: 'status.keyword' });
    expect(orders.columns.find((column) => column.name === 'address')?.dataType).toBe('object');
  });

  it.skipIf(!port)('runs console requests and keeps every value readable', async () => {
    const result = await adapter.runQuery(`GET /${INDEX}/_search\n{"query": {"ids": {"values": ["1"]}}, "_source": ["big", "tags", "address", "total"]}`, 10);
    expect(result.columns).toEqual(['_id', 'big', 'tags', 'address', 'total']);
    expect(result.rows).toEqual([['1', '9007199254740993', '["a","b"]', '{"city":"Recife"}', 1.5]]);
    const cat = await adapter.runQuery(`GET /_cat/indices/${INDEX}?format=json&h=index,docs.count`, 10);
    expect(cat.rows).toEqual([[INDEX, '30']]);
    const text = await adapter.runQuery(`GET /_cat/indices/${INDEX}?h=index&format=txt`, 10);
    expect(text.columns).toEqual(['response']);
    expect(String(text.rows[0][0]).trim()).toBe(INDEX);
    const exists = await adapter.runQuery('HEAD /no_such_index', 10);
    expect(exists.rows).toEqual([[404]]);
  });

  it.skipIf(!port)('turns the buckets of an aggregation into rows for a chart', async () => {
    const result = await adapter.runQuery(`POST /${INDEX}/_search\n{"size": 0, "aggs": {"by_status": {"terms": {"field": "status.keyword"}, "aggs": {"revenue": {"sum": {"field": "total"}}}}}}`, 10);
    expect(result.columns).toEqual(['key', 'doc_count', 'revenue']);
    expect(result.rows).toEqual([['open', 20, 310], ['paid', 10, 170]]);
  });

  it.skipIf(!port)('pages, sorts by the keyword subfield and filters with the table screen', async () => {
    const paid = buildBrowsePage(orders, kind, { offset: 0, limit: 50, filters: [{ column: 'status', operator: 'equals', value: 'paid' }] });
    expect(paid.page.sql).toContain('"status.keyword": "paid"');
    expect((await adapter.queryPage(paid.page)).rows).toHaveLength(10);
    expect((await adapter.queryPage(paid.count)).rows).toEqual([[10]]);
    const sorted = buildBrowsePage(orders, kind, { offset: 2, limit: 3, filters: [{ column: 'total', operator: 'greaterThan', value: '20' }], sort: { column: 'total', isDescending: true } });
    const page = await adapter.queryPage(sorted.page);
    expect(page.columns).toEqual(orders.columns.map((column) => column.name));
    expect(page.rows.map((row) => row[0])).toEqual(['28', '27', '26']);
    const typed = buildBrowsePage(orders, kind, { offset: 0, limit: 50, filters: [], whereExpression: '{"term": {"customer": "c1"}}' });
    expect((await adapter.queryPage(typed.page)).rows).toHaveLength(2);
  });

  it.skipIf(!port)('saves by _id, refusing a document that is gone or already there', async () => {
    const statements = (changes: Parameters<typeof buildRowChangeStatements>[3]) => buildRowChangeStatements(orders, kind, false, changes);
    expect(await adapter.applyStatements(statements([{ type: 'update', key: { _id: '1' }, values: { status: 'sent', total: '99.5' } }]))).toBe(1);
    await expect(adapter.applyStatements(statements([{ type: 'update', key: { _id: '999' }, values: { status: 'x' } }]))).rejects.toThrow('Nothing was saved');
    await expect(adapter.applyStatements(statements([{ type: 'insert', id: 'n1', values: { _id: '1', status: 'dup' } }]))).rejects.toThrow('Nothing was saved');
    expect(await adapter.applyStatements(statements([{ type: 'insert', id: 'n2', values: { _id: '', status: 'new', tags: '["x"]' } }]))).toBe(1);
    expect(await adapter.applyStatements(statements([{ type: 'delete', key: { _id: '2' } }]))).toBe(1);
    await expect(adapter.applyStatements(statements([{ type: 'delete', key: { _id: '2' } }]))).rejects.toThrow('Nothing was saved');
    const one = await adapter.runQuery(`GET /${INDEX}/_search\n{"query": {"ids": {"values": ["1"]}}, "_source": ["status", "total"]}`, 10);
    expect(one.rows).toEqual([['1', 'sent', 99.5]]);
  });

  it.skipIf(!port)('reads SQL page after page up to the row limit', async () => {
    const result = await adapter.runQuery(`POST ${engine.sqlPath}\n{"query": """SELECT customer, total FROM ${INDEX} ORDER BY total""", "fetch_size": 4}`, 10);
    expect(result.columns).toEqual(['customer', 'total']);
    expect(result.rows).toHaveLength(10);
    expect(result.truncated).toBe(true);
  });

  it.skipIf(!port)('explains searches and SQL, exports every hit and reports errors and the version', async () => {
    const plan = await adapter.explain(`GET /${INDEX}/_search\n{"query": {"term": {"customer": "c1"}}}`, 10);
    expect(plan.columns).toContain('explanation');
    expect(String(plan.rows[0][plan.columns.indexOf('explanation')])).toContain('customer:c1');
    const sqlPlan = await adapter.explain(`POST ${engine.sqlPath}\n{"query": "SELECT customer FROM ${INDEX}"}`, 10);
    expect(sqlPlan.columns).toEqual(['plan']);
    const batches: RowBatch[] = [];
    for await (const batch of adapter.streamRows(buildBrowseSelect(orders, kind, { filters: [] }), 7)) {
      batches.push(batch);
    }
    expect(batches.flatMap((batch) => batch.rows).length).toBeGreaterThanOrEqual(29);
    await expect(adapter.runQuery('GET /no_such_index/_search', 10)).rejects.toThrow('index_not_found_exception');
    expect(await adapter.readServerVersion?.()).toMatch(engine.version);
  });
});
