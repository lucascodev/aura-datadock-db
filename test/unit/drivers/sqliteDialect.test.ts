import { describe, expect, it } from 'vitest';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { buildExplain } from '../../../src/application/query/analysis/statements/buildExplain';
import { toSqlLiteral } from '../../../src/application/sql/building/toSqlLiteral';
import { readSqliteConnectionString } from '../../../src/drivers/sqlite/readSqliteConnectionString';
import { orders } from '../../fixtures/shopSchema';

describe('SQLite dialect', () => {
  it('pages with LIMIT and OFFSET, binding numbered placeholders', () => {
    const { page } = buildTablePageQuery(orders, 'sqlite', { offset: 20, limit: 10, filters: [{ column: 'status', operator: 'contains', value: '50%' }] });
    expect(page.sql).toContain(`CAST("status" AS TEXT) LIKE ?1 ESCAPE '\\'`);
    expect(page.sql).toMatch(/ LIMIT 10 OFFSET 20$/);
    expect(page.params).toEqual(['%50\\%%']);
  });

  it('writes literals the way SQLite reads them', () => {
    expect(toSqlLiteral('sqlite', true)).toBe('1');
    expect(toSqlLiteral('sqlite', "it's")).toBe("'it''s'");
    expect(toSqlLiteral('sqlite', Buffer.from([0xde, 0xad]))).toBe("X'dead'");
  });

  it('explains with EXPLAIN QUERY PLAN', () => {
    expect(buildExplain('SELECT 1', 'sqlite')).toBe('EXPLAIN QUERY PLAN SELECT 1');
  });
});

describe('readSqliteConnectionString', () => {
  it.each([
    ['sqlite:///C:/data/shop.db', 'C:/data/shop.db'],
    ['sqlite:///home/ana/shop.db', '/home/ana/shop.db'],
    ['sqlite:shop.db', 'shop.db'],
    ['file:shop%20copy.db?mode=ro', 'shop copy.db'],
  ])('reads the file of %s', (text, database) => {
    expect(readSqliteConnectionString(text)).toEqual({ host: '', database });
  });

  it('leaves other strings alone', () => {
    expect(readSqliteConnectionString('postgres://localhost/shop')).toBeUndefined();
  });
});
