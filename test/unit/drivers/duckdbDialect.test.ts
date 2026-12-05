import { describe, expect, it } from 'vitest';
import { parseConnectionString } from '../../../src/application/connections/saved/parseConnectionString';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { isFileDatabase } from '../../../src/drivers/connection/isFileDatabase';
import { listDatabaseFileExtensions } from '../../../src/drivers/connection/listDatabaseFileExtensions';
import { locateDuckDbError } from '../../../src/infrastructure/database/duckdb/adapter/locateDuckDbError';
import { orders } from '../../fixtures/shopSchema';

describe('DuckDB dialect', () => {
  it('binds $n placeholders cast to the type of the column, and filters with ILIKE', () => {
    const { page } = buildTablePageQuery(orders, 'duckdb', {
      offset: 20,
      limit: 10,
      filters: [
        { column: 'id', operator: 'equals', value: '7' },
        { column: 'status', operator: 'contains', value: '50%' },
      ],
    });
    expect(page.sql).toContain('"id" = CAST($1 AS integer)');
    expect(page.sql).toContain(`CAST("status" AS VARCHAR) ILIKE $2 ESCAPE '\\'`);
    expect(page.sql).toMatch(/ LIMIT 10 OFFSET 20$/);
  });

  it('opens a file, read from a duckdb: connection string', () => {
    expect(isFileDatabase('duckdb')).toBe(true);
    expect(parseConnectionString('duckdb:///C:/data/shop.duckdb')).toMatchObject({ kind: 'duckdb', database: 'C:/data/shop.duckdb' });
    expect(listDatabaseFileExtensions()).toEqual(expect.arrayContaining(['duckdb', 'ddb', 'db', 'sqlite']));
  });
});

describe('locateDuckDbError', () => {
  it('turns the caret DuckDB draws under the line into an offset', () => {
    const sql = 'SELECT 1;\nSELECT 1 FROM FROM orders';
    const message = 'Parser Error: syntax error at or near "FROM"\n\nLINE 2: SELECT 1 FROM FROM orders\n                      ^';
    expect(locateDuckDbError(sql, message)).toBe(sql.indexOf('FROM orders') + 1);
  });

  it('finds the place in a long line DuckDB cut around the error', () => {
    const sql = `SELECT ${'a, '.repeat(40)}nope FROM orders`;
    const shown = 'LINE 1: ...a, a, a, nope FROM orders';
    const message = `Binder Error: column "nope" not found\n\n${shown}\n${' '.repeat(shown.indexOf('nope'))}^`;
    expect(locateDuckDbError(sql, message)).toBe(sql.indexOf('nope') + 1);
  });

  it('gives nothing when the message points at no line', () => {
    expect(locateDuckDbError('SELECT 1', 'Catalog Error: Table with name x does not exist!')).toBeUndefined();
  });
});
