import { describe, expect, it } from 'vitest';
import { buildBrowsePage } from '../../../src/application/editing/browsing/buildBrowsePage';
import { buildRowChangeStatements } from '../../../src/application/editing/rows/buildRowChangeStatements';
import { parseConsoleRequest } from '../../../src/application/query/console/parsing/parseConsoleRequest';
import type { TableDefinition } from '../../../src/domain/schema/model/TableDefinition';

const orders: TableDefinition = {
  namespace: 'docker-cluster',
  name: 'orders',
  kind: 'table',
  columns: [
    { name: '_id', dataType: 'keyword', nullable: false, isPrimaryKey: true },
    { name: 'status', dataType: 'text', nullable: true, isPrimaryKey: false, exactField: 'status.keyword' },
    { name: 'note', dataType: 'text', nullable: true, isPrimaryKey: false },
    { name: 'customer', dataType: 'keyword', nullable: true, isPrimaryKey: false },
    { name: 'total', dataType: 'double', nullable: true, isPrimaryKey: false },
    { name: 'big', dataType: 'long', nullable: true, isPrimaryKey: false },
    { name: 'paid', dataType: 'boolean', nullable: true, isPrimaryKey: false },
    { name: 'address', dataType: 'object', nullable: true, isPrimaryKey: false },
  ],
  primaryKey: ['_id'],
  foreignKeys: [],
  indexes: [],
};

function bodyOf(sql: string): Record<string, unknown> {
  return JSON.parse(parseConsoleRequest(sql).body ?? '{}') as Record<string, unknown>;
}

describe('table screen of an index', () => {
  it('pages with from and size, asks for the mapped fields and counts with _count', () => {
    const { page, count } = buildBrowsePage(orders, 'elasticsearch', { offset: 20, limit: 10, filters: [] });
    expect(page.sql.split('\n')[0]).toBe('POST /orders/_search');
    expect(bodyOf(page.sql)).toEqual({ from: 20, size: 10, query: { match_all: {} }, _source: ['status', 'note', 'customer', 'total', 'big', 'paid', 'address'] });
    expect(page.preview).toBe(page.sql);
    expect(count.sql.split('\n')[0]).toBe('POST /orders/_count');
  });

  it('compares whole values on keyword fields and matches analyzed text as a phrase', () => {
    const { page } = buildBrowsePage(orders, 'opensearch', {
      offset: 0,
      limit: 10,
      sort: { column: 'status', isDescending: true },
      filters: [
        { column: 'status', operator: 'equals', value: 'paid' },
        { column: 'note', operator: 'equals', value: 'gift wrap' },
        { column: 'customer', operator: 'contains', value: 'a*b' },
        { column: 'total', operator: 'greaterThan', value: '10.5' },
        { column: 'customer', operator: 'notEquals', value: 'c9' },
        { column: 'address', operator: 'isNull', value: '' },
      ],
    });
    const body = bodyOf(page.sql);
    expect(body.query).toEqual({
      bool: {
        filter: [
          { term: { 'status.keyword': 'paid' } },
          { match_phrase: { note: 'gift wrap' } },
          { wildcard: { customer: { value: '*a\\*b*', case_insensitive: true } } },
          { range: { total: { gt: 10.5 } } },
        ],
        must_not: [{ term: { customer: 'c9' } }, { exists: { field: 'address' } }],
      },
    });
    expect(body.sort).toEqual([{ 'status.keyword': { order: 'desc' } }]);
  });

  it('adds a query typed by hand and refuses one that is not a JSON object', () => {
    const { page } = buildBrowsePage(orders, 'elasticsearch', { offset: 0, limit: 10, filters: [], whereExpression: '{"match": {"note": "gift"}}' });
    expect(bodyOf(page.sql).query).toEqual({ bool: { filter: [{ match: { note: 'gift' } }] } });
    expect(() => buildBrowsePage(orders, 'elasticsearch', { offset: 0, limit: 10, filters: [], whereExpression: '[1]' })).toThrow('query of the Query DSL');
  });

  it('changes one document by _id, refreshing so the next page shows it', () => {
    // Deletes run first and inserts last.
    const [remove, update, insert, insertWithId] = buildRowChangeStatements(orders, 'elasticsearch', false, [
      { type: 'update', key: { _id: 'a/1' }, values: { total: '12.5', big: '9007199254740993', paid: 'true', address: '{"city":"Recife"}', customer: '["c1","c2"]' } },
      { type: 'insert', id: 'n1', values: { _id: '', status: 'new' } },
      { type: 'insert', id: 'n2', values: { _id: 'x9', status: 'new' } },
      { type: 'delete', key: { _id: 'a/1' } },
    ]);
    expect(update.sql.split('\n')[0]).toBe('POST /orders/_update/a%2F1?refresh=wait_for');
    expect(bodyOf(update.sql)).toEqual({ doc: { total: 12.5, big: '9007199254740993', paid: true, address: { city: 'Recife' }, customer: ['c1', 'c2'] } });
    expect(update.expectedRows).toBe(1);
    expect(insert.sql.split('\n')[0]).toBe('POST /orders/_doc?refresh=wait_for');
    expect(insertWithId.sql.split('\n')[0]).toBe('PUT /orders/_create/x9?refresh=wait_for');
    expect(remove.sql).toBe('DELETE /orders/_doc/a%2F1?refresh=wait_for');
  });
});
