import { describe, expect, it } from 'vitest';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { parseConnectionString } from '../../../src/application/connections/saved/parseConnectionString';
import { bindTrinoParameters } from '../../../src/infrastructure/database/trino/adapter/bindTrinoParameters';
import { orders } from '../../fixtures/shopSchema';

describe('Trino dialect', () => {
  it('pages with OFFSET before LIMIT', () => {
    expect(buildTablePageQuery(orders, 'trino', { offset: 20, limit: 10, filters: [] }).page.sql).toMatch(/ OFFSET 20 LIMIT 10$/);
  });

  it('casts a compared filter value to the type of its column, since Trino does not convert text', () => {
    const { page } = buildTablePageQuery(orders, 'trino', { offset: 0, limit: 10, filters: [{ column: 'id', operator: 'equals', value: '7' }] });
    expect(page.sql).toContain('"id" = CAST(? AS integer)');
    expect(page.params).toEqual(['7']);
  });

  it('leaves the filters of other databases as they were', () => {
    const { page } = buildTablePageQuery(orders, 'postgres', { offset: 0, limit: 10, filters: [{ column: 'id', operator: 'equals', value: '7' }] });
    expect(page.sql).toContain('"id" = $1');
  });

  it('binds values with EXECUTE IMMEDIATE, keeping quotes inside them apart', () => {
    expect(bindTrinoParameters('trino', 'SELECT * FROM t WHERE name = ? AND id = ?', ["O'Brien", null])).toBe(
      "EXECUTE IMMEDIATE 'SELECT * FROM t WHERE name = ? AND id = ?' USING 'O''Brien', NULL",
    );
    expect(bindTrinoParameters('trino', 'SELECT 1', [])).toBe('SELECT 1');
  });

  it('finds the Trino image', () => {
    expect(findDriverByImage('trinodb/trino:482')?.id).toBe('trino');
    expect(findDriverByImage('trino')?.id).toBe('trino');
  });

  it('reads the catalog of a Trino connection string, with or without jdbc:', () => {
    expect(parseConnectionString('trino://ana@trino.example.com:8443/tpch/tiny?SSL=true')).toMatchObject({ kind: 'trino', host: 'trino.example.com', port: '8443', user: 'ana', database: 'tpch' });
    expect(parseConnectionString('jdbc:trino://localhost:8080/memory')).toMatchObject({ kind: 'trino', port: '8080', database: 'memory' });
  });
});
