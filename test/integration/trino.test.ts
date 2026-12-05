import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TEST_ADAPTER_CONTEXT } from '../fixtures/testAdapterContext';
import { buildTablePageQuery } from '../../src/application/editing/tableQuery/buildTablePageQuery';
import type { ConnectionTarget } from '../../src/domain/connection/model/ConnectionTarget';
import type { RowBatch } from '../../src/domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../src/domain/database/ports/DatabaseAdapter';
import { createAdapter } from '../../src/infrastructure/database/factory/createAdapter';

const port = process.env.DATADOCK_TEST_TRINO_PORT;

function toTarget(catalog?: string): ConnectionTarget {
  return {
    id: `trino-${catalog ?? 'server'}`,
    key: 'docker:trino-test',
    name: 'trino-test',
    detail: 'trinodb/trino',
    source: 'docker',
    kind: 'trino',
    host: '127.0.0.1',
    port: Number(port),
    user: 'datadock',
    database: catalog,
    credentialSource: 'container-env',
    isRemote: false,
    isReadOnly: false,
    tls: { mode: 'off' },
  };
}

async function open(catalog?: string): Promise<DatabaseAdapter> {
  const adapter = createAdapter(toTarget(catalog), TEST_ADAPTER_CONTEXT);
  await adapter.connect();
  return adapter;
}

describe.skipIf(!port)('Trino against a real server', () => {
  let tpch: DatabaseAdapter;
  let memory: DatabaseAdapter;

  beforeAll(async () => {
    [tpch, memory] = await Promise.all([open('tpch'), open('memory')]);
    await memory.runQuery('CREATE TABLE IF NOT EXISTS memory.default.values_kept (id BIGINT, payload VARBINARY, note VARCHAR)', 10);
  });

  afterAll(async () => {
    await memory.runQuery('DROP TABLE IF EXISTS memory.default.values_kept', 10);
    await Promise.all([tpch.dispose(), memory.dispose()]);
  });

  it('lists catalogs as databases and their schemas as namespaces', async () => {
    const server = await open();
    try {
      expect(await server.listDatabases()).toEqual(expect.arrayContaining(['tpch', 'memory', 'system']));
    } finally {
      await server.dispose();
    }
    const namespaces = await tpch.listNamespaces();
    expect(namespaces).toEqual(expect.arrayContaining(['tiny', 'sf1']));
    expect(namespaces).not.toContain('information_schema');
  });

  it('reads tables and columns from information_schema', async () => {
    const schema = await tpch.readSchema('tiny');
    const nation = schema.tables.find((table) => table.name === 'nation');
    expect(nation?.kind).toBe('table');
    expect(nation?.columns.map((column) => [column.name, column.dataType])).toEqual([
      ['nationkey', 'bigint'],
      ['name', 'varchar(25)'],
      ['regionkey', 'bigint'],
      ['comment', 'varchar(152)'],
    ]);
  });

  it('runs a query with column types and stops at the row limit', async () => {
    const count = await tpch.runQuery('SELECT count(*) AS n FROM tiny.nation', 10);
    expect(count).toMatchObject({ columns: ['n'], columnTypes: ['bigint'], rows: [[25]], truncated: false });
    const limited = await tpch.runQuery('SELECT orderkey FROM tiny.orders', 7);
    expect(limited.rows).toHaveLength(7);
    expect(limited.truncated).toBe(true);
  });

  it('pages and filters the table screen, casting a value to the type of its column', async () => {
    const schema = await tpch.readSchema('tiny');
    const nation = schema.tables.find((table) => table.name === 'nation');
    if (!nation) {
      throw new Error('nation not found');
    }
    const byKey = buildTablePageQuery(nation, 'trino', { offset: 0, limit: 5, filters: [{ column: 'regionkey', operator: 'equals', value: '1' }] });
    expect((await tpch.queryPage(byKey.page)).rows).toHaveLength(5);
    const byName = buildTablePageQuery(nation, 'trino', { offset: 0, limit: 5, filters: [{ column: 'name', operator: 'contains', value: 'AN' }] });
    expect((await tpch.queryPage(byName.page)).rows.map((row) => row[1])).toEqual(expect.arrayContaining(['JAPAN', 'IRAN']));
  });

  it('explains a query as text', async () => {
    const plan = await tpch.explain('SELECT * FROM tiny.nation WHERE regionkey = 1', 100);
    expect(plan.columns).toEqual(['Query Plan']);
    expect(String(plan.rows[0][0])).toContain('nation');
  });

  it('points at the position of an error', async () => {
    await expect(tpch.runQuery('SELECT nope\nFROM tiny.nation', 10)).rejects.toMatchObject({ position: 8 });
  });

  it('keeps integers and bytes a JSON number or text would change', async () => {
    await memory.runQuery("INSERT INTO memory.default.values_kept VALUES (9007199254740993, X'DEADBEEF', 'big')", 10);
    const result = await memory.runQuery("SELECT id, payload FROM memory.default.values_kept WHERE note = 'big'", 10);
    expect(result.rows[0][0]).toBe('9007199254740993');
    expect(Buffer.isBuffer(result.rows[0][1]) ? result.rows[0][1].toString('hex') : result.rows[0][1]).toBe('deadbeef');
  });

  it('streams every row for an export', async () => {
    const batches: RowBatch[] = [];
    for await (const batch of tpch.streamRows({ sql: 'SELECT nationkey FROM tiny.nation', params: [], preview: '' }, 10)) {
      batches.push(batch);
    }
    expect(batches[0].columns).toEqual(['nationkey']);
    expect(batches.flatMap((batch) => batch.rows)).toHaveLength(25);
  });

  it('cancels a running query', async () => {
    const running = tpch.runQuery('SELECT count(*) FROM sf100.lineitem a CROSS JOIN sf100.lineitem b', 10);
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await tpch.cancelRunningQuery();
    await expect(running).rejects.toThrow();
    expect((await tpch.runQuery('SELECT 1', 10)).rows).toEqual([[1]]);
  });

  it('reads the version of the server', async () => {
    expect(await tpch.readServerVersion?.()).toMatch(/^\d+/);
  });
});
