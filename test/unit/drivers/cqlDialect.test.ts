import { types } from 'cassandra-driver';
import { describe, expect, it } from 'vitest';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { withRowCheck } from '../../../src/infrastructure/database/cassandra/adapter/withRowCheck';
import { matchParameterColumns } from '../../../src/infrastructure/database/cassandra/params/matchParameterColumns';
import { toCassandraValue } from '../../../src/infrastructure/database/cassandra/params/toCassandraValue';
import { orders } from '../../fixtures/shopSchema';

describe('CQL dialect', () => {
  it('reads the rows before a page instead of OFFSET, and never orders', () => {
    const { page, count } = buildTablePageQuery(orders, 'cassandra', { offset: 20, limit: 10, filters: [] });
    expect(page.sql).toBe('SELECT * FROM "public"."orders" LIMIT 30');
    expect(page.skipRows).toBe(20);
    expect(count.sql).toBe('SELECT COUNT(*) FROM "public"."orders"');
  });

  it('asks to allow filtering only when there is a filter', () => {
    const { page, count } = buildTablePageQuery(orders, 'cassandra', { offset: 0, limit: 10, filters: [{ column: 'status', operator: 'equals', value: 'paid' }] });
    expect(page.sql).toBe('SELECT * FROM "public"."orders" WHERE "status" = ? LIMIT 10 ALLOW FILTERING');
    expect(page.skipRows).toBeUndefined();
    expect(count.sql).toMatch(/ALLOW FILTERING$/);
  });

  it('finds the Cassandra and ScyllaDB images', () => {
    expect(findDriverByImage('cassandra:5.0.9')?.id).toBe('cassandra');
    expect(findDriverByImage('scylladb/scylla:2026.4.0')?.id).toBe('scylladb');
  });
});

describe('Cassandra parameters', () => {
  it('names the column of each value in the statements of the table screen', () => {
    expect(matchParameterColumns('UPDATE "shop"."orders" SET "status" = ? WHERE "customer_id" = ? AND "id" = ?')).toEqual({ keyspace: 'shop', table: 'orders', columns: ['status', 'customer_id', 'id'] });
    expect(matchParameterColumns('INSERT INTO "shop"."orders" ("customer_id", "id") VALUES (?, ?)')?.columns).toEqual(['customer_id', 'id']);
    expect(matchParameterColumns('SELECT now() FROM system.local')).toBeUndefined();
  });

  it('turns text into the CQL type of the column', () => {
    const { dataTypes } = types;
    expect(toCassandraValue('7', { code: dataTypes.int })).toBe(7);
    expect(toCassandraValue('9007199254740993', { code: dataTypes.bigint })?.toString()).toBe('9007199254740993');
    expect(toCassandraValue('true', { code: dataTypes.boolean })).toBe(true);
    expect(toCassandraValue('["a","b"]', { code: dataTypes.set })).toEqual(['a', 'b']);
    expect(toCassandraValue('dead', { code: dataTypes.blob })).toEqual(Buffer.from('dead', 'hex'));
    expect(toCassandraValue(null, { code: dataTypes.int })).toBeNull();
    expect(() => toCassandraValue('abc', { code: dataTypes.int })).toThrow('"abc" is not a number.');
  });

  it('checks that the row was there with a lightweight transaction', () => {
    const update = { sql: 'UPDATE "s"."t" SET "a" = ? WHERE "id" = ?;', params: [], preview: '', expectedRows: 1 };
    expect(withRowCheck(update)).toBe('UPDATE "s"."t" SET "a" = ? WHERE "id" = ? IF EXISTS');
    expect(withRowCheck({ ...update, sql: 'INSERT INTO "s"."t" ("id") VALUES (?)' })).toMatch(/IF NOT EXISTS$/);
    expect(withRowCheck({ ...update, expectedRows: undefined })).toBe(update.sql);
  });
});
