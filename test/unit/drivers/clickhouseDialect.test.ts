import { describe, expect, it } from 'vitest';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { toSqlLiteral } from '../../../src/application/sql/building/toSqlLiteral';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { resolveClickHouseCredentials } from '../../../src/drivers/clickhouse/resolveClickHouseCredentials';
import { orders } from '../../fixtures/shopSchema';

describe('ClickHouse dialect', () => {
  it('binds typed parameters, cast to the type of the column, and filters case-insensitively', () => {
    const { page } = buildTablePageQuery(orders, 'clickhouse', {
      offset: 20,
      limit: 10,
      filters: [
        { column: 'id', operator: 'equals', value: '7' },
        { column: 'status', operator: 'contains', value: 'pa' },
      ],
    });
    expect(page.sql).toContain('"id" = CAST({p1:Nullable(String)} AS integer)');
    expect(page.sql).toContain('toString("status") ILIKE {p2:Nullable(String)}');
    expect(page.sql).toMatch(/ LIMIT 10 OFFSET 20$/);
    expect(page.params).toEqual(['7', '%pa%']);
  });

  it('escapes backslashes in string literals, as ClickHouse reads them', () => {
    expect(toSqlLiteral('clickhouse', "C:\\it's")).toBe("'C:\\\\it''s'");
    expect(toSqlLiteral('clickhouse', Buffer.from([0xde, 0xad]))).toBe("unhex('dead')");
  });

  it('finds the server image and reads its credentials', () => {
    expect(findDriverByImage('clickhouse/clickhouse-server:25.8')?.id).toBe('clickhouse');
    expect(findDriverByImage('yandex/clickhouse-server')?.id).toBe('clickhouse');
    expect(resolveClickHouseCredentials({})).toEqual({ user: 'default', password: undefined, database: undefined });
    expect(resolveClickHouseCredentials({ CLICKHOUSE_USER: 'ana', CLICKHOUSE_PASSWORD: 'pw', CLICKHOUSE_DB: 'shop' })).toEqual({ user: 'ana', password: 'pw', database: 'shop' });
  });
});
