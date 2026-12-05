import { describe, expect, it } from 'vitest';
import { buildBrowsePage } from '../../../src/application/editing/browsing/buildBrowsePage';
import { buildRowChangeStatements } from '../../../src/application/editing/rows/buildRowChangeStatements';
import type { TableDefinition } from '../../../src/domain/schema/model/TableDefinition';

const users: TableDefinition = {
  namespace: 'db2',
  name: 'user:*',
  kind: 'table',
  columns: ['key', 'type', 'ttl', 'size', 'value'].map((name) => ({ name, dataType: name, nullable: true, isPrimaryKey: name === 'key' || name === 'type' })),
  primaryKey: ['key', 'type'],
  foreignKeys: [],
  indexes: [],
};

const save = (changes: Parameters<typeof buildRowChangeStatements>[3]) => buildRowChangeStatements(users, 'redis', false, changes);

describe('table screen of a group of keys', () => {
  it('reads the database from the namespace and the keys from the pattern and the filters', () => {
    const { page, count } = buildBrowsePage(users, 'redis', {
      offset: 20,
      limit: 10,
      sort: { column: 'key', isDescending: true },
      whereExpression: 'user:1*',
      filters: [{ column: 'type', operator: 'equals', value: 'hash' }],
    });
    expect(JSON.parse(page.sql)).toEqual({ op: 'scan', database: 2, pattern: 'user:*', match: 'user:1*', filters: [{ column: 'type', operator: 'equals', value: 'hash' }], isDescending: true, offset: 20, limit: 10 });
    expect(JSON.parse(count.sql).op).toBe('count');
    expect(page.preview).toBe('SCAN 0 MATCH user:* COUNT 1000');
  });

  it('filters by name and type only, and sorts by name only', () => {
    expect(() => buildBrowsePage(users, 'redis', { offset: 0, limit: 10, filters: [{ column: 'value', operator: 'contains', value: 'x' }] })).toThrow('filtered by their name');
    expect(() => buildBrowsePage(users, 'redis', { offset: 0, limit: 10, filters: [{ column: 'type', operator: 'contains', value: 'h' }] })).toThrow('filtered by their name');
    expect(() => buildBrowsePage(users, 'redis', { offset: 0, limit: 10, filters: [], sort: { column: 'ttl', isDescending: false } })).toThrow('sorted by their name only');
  });

  it('writes each value in the shape of its type, previewed as redis-cli commands', () => {
    const [hash, zset] = save([
      { type: 'insert', id: 'n1', values: { key: 'user:9', type: 'hash', value: '{"name": "Ana", "age": 30}', ttl: '60' } },
      { type: 'insert', id: 'n2', values: { key: 'rank', type: 'zset', value: '{"ana": 10, "bia": "2.5"}' } },
    ]);
    expect(JSON.parse(hash.sql)).toEqual({ op: 'write', database: 2, key: 'user:9', mode: 'create', type: 'hash', value: { type: 'hash', fields: { name: 'Ana', age: '30' } }, ttl: 60 });
    expect(hash.preview).toBe('HSET user:9 name Ana age 30\nEXPIRE user:9 60');
    expect(zset.preview).toBe('ZADD rank 10 ana 2.5 bia');
    expect(hash.expectedRows).toBe(1);
  });

  it('updates a key by name and type, renaming it or changing its value and TTL', () => {
    const [update] = save([{ type: 'update', key: { key: 'user:9', type: 'list' }, values: { key: 'user:10', value: '["a b", "c"]', ttl: '' } }]);
    expect(JSON.parse(update.sql)).toMatchObject({ op: 'write', key: 'user:9', mode: 'update', type: 'list', renameTo: 'user:10', value: { type: 'list', items: ['a b', 'c'] }, ttl: null });
    expect(update.preview).toBe('RENAMENX user:9 user:10\nDEL user:10\nRPUSH user:10 "a b" c\nPERSIST user:10');
    const [remove] = save([{ type: 'delete', key: { key: 'user:9', type: 'list' } }]);
    expect(remove.preview).toBe('DEL user:9');
  });

  it('refuses a value that does not fit its type', () => {
    expect(() => save([{ type: 'insert', id: 'n', values: { key: '', value: 'x' } }])).toThrow('needs a name');
    expect(() => save([{ type: 'insert', id: 'n', values: { key: 'k', type: 'hash', value: '[1]' } }])).toThrow('is a JSON object');
    expect(() => save([{ type: 'insert', id: 'n', values: { key: 'k', type: 'list', value: '[]' } }])).toThrow('at least one element');
    expect(() => save([{ type: 'insert', id: 'n', values: { key: 'k', type: 'stream', value: '[]' } }])).toThrow('cannot be written here');
    expect(() => save([{ type: 'insert', id: 'n', values: { key: 'k', value: 'x', ttl: '-5' } }])).toThrow('whole number of seconds');
    expect(() => save([{ type: 'update', key: { key: 'k', type: 'string' }, values: { type: 'hash' } }])).toThrow('type of a key cannot change');
  });
});
