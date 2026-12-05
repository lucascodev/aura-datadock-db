import { describe, expect, it } from 'vitest';
import { buildAddColumn } from '../../../src/application/editing/structure/buildAddColumn';
import { buildRenameColumn } from '../../../src/application/editing/structure/buildRenameColumn';
import { buildRenameTable } from '../../../src/application/editing/structure/buildRenameTable';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { buildExplain } from '../../../src/application/query/analysis/statements/buildExplain';
import { scanStatements } from '../../../src/application/query/analysis/statements/scanStatements';
import { toSqlLiteral } from '../../../src/application/sql/building/toSqlLiteral';
import { orders } from '../../fixtures/shopSchema';

const table = { namespace: 'dbo', name: 'orders' };

describe('SQL Server dialect', () => {
  it('pages with OFFSET and FETCH, adding an order when the table has no key', () => {
    expect(buildTablePageQuery(orders, 'sqlserver', { offset: 20, limit: 10, filters: [] }).page.sql).toMatch(
      /ORDER BY "id" OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY$/,
    );
    const keyless = { ...orders, primaryKey: [] };
    expect(buildTablePageQuery(keyless, 'sqlserver', { offset: 0, limit: 10, filters: [] }).page.sql).toMatch(
      /FROM "public"\."orders" ORDER BY \(SELECT NULL\) OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY$/,
    );
  });

  it('binds with @p placeholders and escapes LIKE explicitly', () => {
    const { page } = buildTablePageQuery(orders, 'sqlserver', { offset: 0, limit: 10, filters: [{ column: 'status', operator: 'contains', value: '50%' }] });
    expect(page.sql).toContain(`CAST("status" AS NVARCHAR(MAX)) LIKE @p1 ESCAPE '\\'`);
    expect(page.params).toEqual(['%50\\%%']);
  });

  it('writes literals the way T-SQL reads them', () => {
    expect(toSqlLiteral('sqlserver', true)).toBe('1');
    expect(toSqlLiteral('sqlserver', "São Paulo's")).toBe("N'São Paulo''s'");
    expect(toSqlLiteral('sqlserver', 'C:\\temp')).toBe("N'C:\\temp'");
    expect(toSqlLiteral('sqlserver', Buffer.from([0xde, 0xad]))).toBe('0xdead');
  });

  it('renames through sp_rename, with the new name as plain text', () => {
    expect(buildRenameTable('sqlserver', table, 'sales')).toBe(`EXEC sp_rename N'"dbo"."orders"', N'sales';`);
    expect(buildRenameColumn('sqlserver', table, 'status', 'it\'s "new"')).toBe(`EXEC sp_rename N'"dbo"."orders"."status"', N'it''s "new"', 'COLUMN';`);
  });

  it('adds a column without the COLUMN keyword', () => {
    expect(buildAddColumn('sqlserver', table, { name: 'note', dataType: 'nvarchar(200)', isNullable: true })).toBe('ALTER TABLE "dbo"."orders" ADD "note" nvarchar(200);');
  });

  it('refuses to explain, since T-SQL has no EXPLAIN', () => {
    expect(() => buildExplain('SELECT 1', 'sqlserver')).toThrow('SQL Server cannot show the plan of a query here.');
  });
});

describe('scanning T-SQL', () => {
  it('splits batches on GO lines', () => {
    const statements = scanStatements('CREATE TABLE a (id INT)\nGO\nCREATE VIEW v AS SELECT id FROM a\ngo 2\nSELECT 1', 'sqlserver');
    expect(statements.map((statement) => statement.text)).toEqual(['CREATE TABLE a (id INT)', 'CREATE VIEW v AS SELECT id FROM a', 'SELECT 1']);
  });

  it('does not take GO inside a line or a name for a separator', () => {
    expect(scanStatements('SELECT 1 AS GO; SELECT goal FROM t', 'sqlserver')).toHaveLength(2);
    expect(scanStatements('SELECT 1\n  GOTO_label', 'sqlserver')).toHaveLength(1);
  });

  it('keeps semicolons and quotes inside bracketed names', () => {
    const [statement] = scanStatements("SELECT [a;b], [it's]]] FROM t", 'sqlserver');
    expect(statement.text).toBe("SELECT [a;b], [it's]]] FROM t");
  });

  it('does not treat a backslash as an escape inside strings', () => {
    expect(scanStatements("SELECT 'C:\\'; SELECT 2", 'sqlserver')).toHaveLength(2);
  });

  it('leaves brackets alone in other dialects', () => {
    expect(scanStatements("SELECT arr[1]; SELECT ']'", 'postgres')).toHaveLength(2);
  });
});
