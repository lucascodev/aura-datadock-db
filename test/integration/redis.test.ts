import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildBrowsePage } from '../../src/application/editing/browsing/buildBrowsePage';
import { buildBrowseSelect } from '../../src/application/editing/browsing/buildBrowseSelect';
import { buildRowChangeStatements } from '../../src/application/editing/rows/buildRowChangeStatements';
import type { ConnectionTarget } from '../../src/domain/connection/model/ConnectionTarget';
import type { RowBatch } from '../../src/domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../src/domain/database/ports/DatabaseAdapter';
import type { DriverId } from '../../src/domain/driver/model/DriverId';
import type { TableDefinition } from '../../src/domain/schema/model/TableDefinition';
import { createAdapter } from '../../src/infrastructure/database/factory/createAdapter';
import { TEST_ADAPTER_CONTEXT } from '../fixtures/testAdapterContext';

interface Engine {
  readonly kind: DriverId;
  readonly port?: string;
  readonly password?: string;
  readonly version: RegExp;
}

// The password of docker-compose.test.yml; Valkey runs without one.
const engines: readonly Engine[] = [
  { kind: 'redis', port: process.env.DATADOCK_TEST_REDIS_PORT, password: 'Datadock2026', version: /^8\./ },
  { kind: 'valkey', port: process.env.DATADOCK_TEST_VALKEY_PORT, version: /^9\./ },
];

// A database of its own, so the tests never touch keys of db0.
const DATABASE = '5';
const NAMESPACE = `db${DATABASE}`;

function toTarget({ kind, port, password }: Engine): ConnectionTarget {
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
    password,
    database: DATABASE,
    credentialSource: password ? 'container-env' : 'missing',
    isRemote: false,
    isReadOnly: false,
    tls: { mode: 'off' },
  };
}

describe.each(engines)('$kind against a real server', (engine) => {
  let adapter: DatabaseAdapter;
  let users: TableDefinition;
  const { kind, port } = engine;
  const run = (command: string) => adapter.runQuery(command, 1000);

  beforeAll(async () => {
    if (!port) {
      return;
    }
    adapter = createAdapter(toTarget(engine), TEST_ADAPTER_CONTEXT);
    await adapter.connect();
    await run(`SELECT ${DATABASE}`);
    await run('FLUSHDB');
    for (let id = 1; id <= 30; id++) {
      await run(`HSET user:${String(id).padStart(2, '0')} name "User ${id}" city ${id % 2 === 0 ? 'Recife' : 'Natal'}`);
    }
    await run('SET counter 42');
    await run('EXPIRE counter 3600');
    await run('RPUSH queue:jobs a b c');
    await run('SADD tag:hot x y');
    await run('ZADD rank:players 10 ana 20 bia');
    await run('SET "greeting with space" "olá\\nmundo"');
    const found = (await adapter.readSchema(NAMESPACE)).tables.find((table) => table.name === 'user:*');
    if (!found) {
      throw new Error('user:* not found');
    }
    users = found;
  }, 60_000);

  afterAll(async () => {
    await adapter?.runQuery('FLUSHDB', 10);
    await adapter?.dispose();
  });

  it.skipIf(!port)('lists the databases with keys and groups the keys by prefix', async () => {
    expect(await adapter.listNamespaces()).toContain(NAMESPACE);
    expect(await adapter.listDatabases()).toHaveLength(16);
    expect((await adapter.listTables(NAMESPACE)).map((table) => table.name)).toEqual(['*', 'queue:*', 'rank:*', 'tag:*', 'user:*']);
    expect(users.primaryKey).toEqual(['key', 'type']);
    expect(users.keyShapes).toEqual([{ pattern: 'user:<number>', type: 'hash' }]);
    expect((await adapter.readSchema(NAMESPACE)).tables[0].keyShapes).toBeUndefined();
  });

  it.skipIf(!port)('runs redis-cli commands and lays the replies out as grids', async () => {
    expect((await run('GET counter')).rows).toEqual([['42']]);
    expect((await run('HGETALL user:01')).rows).toEqual([['name', 'User 1'], ['city', 'Natal']]);
    expect((await run('ZRANGE rank:players 0 -1 WITHSCORES')).rows).toEqual([['ana', 10], ['bia', 20]]);
    expect((await run('LRANGE queue:jobs 0 -1')).rows).toEqual([['a'], ['b'], ['c']]);
    expect((await run('GET "greeting with space"')).rows).toEqual([['olá\nmundo']]);
    const info = await run('INFO server');
    expect(info.columns).toEqual(['field', 'value']);
    await expect(run('HGETALL')).rejects.toThrow(/wrong number of arguments/i);
  });

  it.skipIf(!port)('pages, sorts and filters the keys of a group, with each value in the shape of its type', async () => {
    const page = buildBrowsePage(users, kind, { offset: 2, limit: 3, filters: [], sort: { column: 'key', isDescending: true } });
    const result = await adapter.queryPage(page.page);
    expect(result.columns).toEqual(['key', 'type', 'ttl', 'size', 'value']);
    expect(result.rows.map((row) => row[0])).toEqual(['user:28', 'user:27', 'user:26']);
    expect(result.rows[0].slice(1)).toEqual(['hash', null, 2, '{"name":"User 28","city":"Recife"}']);
    expect((await adapter.queryPage(page.count)).rows).toEqual([[30]]);
    const all = (await adapter.readSchema(NAMESPACE)).tables[0];
    const filtered = buildBrowsePage(all, kind, { offset: 0, limit: 50, filters: [{ column: 'type', operator: 'notEquals', value: 'hash' }], whereExpression: '[cqrt]*' });
    const rows = (await adapter.queryPage(filtered.page)).rows;
    expect(rows.map((row) => [row[0], row[1]])).toEqual([['counter', 'string'], ['queue:jobs', 'list'], ['rank:players', 'zset'], ['tag:hot', 'set']]);
    expect(Number(rows[0][2])).toBeGreaterThan(3000);
    expect(rows[2][4]).toBe('{"ana":10,"bia":20}');
  });

  it.skipIf(!port)('saves keys one by one, refusing a key that is gone, already there or of another type', async () => {
    const all = (await adapter.readSchema(NAMESPACE)).tables[0];
    const save = (changes: Parameters<typeof buildRowChangeStatements>[3]) => adapter.applyStatements(buildRowChangeStatements(all, kind, false, changes));
    expect(await save([{ type: 'insert', id: 'n1', values: { key: 'cart:9', type: 'list', value: '["p1", "p2"]', ttl: '60' } }])).toBe(1);
    await expect(save([{ type: 'insert', id: 'n2', values: { key: 'cart:9', type: 'string', value: 'x' } }])).rejects.toThrow('Nothing was saved');
    expect(await save([{ type: 'update', key: { key: 'cart:9', type: 'list' }, values: { value: '["p3"]' } }])).toBe(1);
    expect((await run('LRANGE cart:9 0 -1')).rows).toEqual([['p3']]);
    expect(Number((await run('TTL cart:9')).rows[0][0])).toBeGreaterThan(50);
    expect(await save([{ type: 'update', key: { key: 'cart:9', type: 'list' }, values: { key: 'cart:10', ttl: null } }])).toBe(1);
    expect((await run('TTL cart:10')).rows).toEqual([[-1]]);
    await expect(save([{ type: 'update', key: { key: 'cart:10', type: 'hash' }, values: { value: '{"a": "1"}' } }])).rejects.toThrow('Nothing was saved');
    expect(await save([{ type: 'delete', key: { key: 'cart:10', type: 'list' } }])).toBe(1);
    await expect(save([{ type: 'delete', key: { key: 'cart:10', type: 'list' } }])).rejects.toThrow('Nothing was saved');
  });

  it.skipIf(!port)('exports every key, has no plan and reads the version', async () => {
    const batches: RowBatch[] = [];
    for await (const batch of adapter.streamRows(buildBrowseSelect(users, kind, { filters: [] }), 7)) {
      batches.push(batch);
    }
    expect(batches.flatMap((batch) => batch.rows)).toHaveLength(30);
    await expect(adapter.explain('GET counter', 10)).rejects.toThrow('has no query plan');
    expect(await adapter.readServerVersion?.()).toMatch(engine.version);
  });
});
