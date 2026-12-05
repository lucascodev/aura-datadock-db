import { describe, expect, it } from 'vitest';
import type { FieldPacket } from 'mysql2';
import { toMysqlTypeName } from '../../../../src/infrastructure/database/mysql/adapter/toMysqlTypeName';
import { toColumnTypes } from '../../../../src/infrastructure/database/sqlserver/requests/toColumnTypes';

// Only the properties toMysqlTypeName reads; mysql2 types the rest of the packet as required.
const field = (values: Record<string, unknown>): FieldPacket => ({ name: 'c', ...values }) as unknown as FieldPacket;

describe('toMysqlTypeName', () => {
  it('names a column from its protocol code', () => {
    expect(toMysqlTypeName(field({ columnType: 0x08 }))).toBe('bigint');
    expect(toMysqlTypeName(field({ columnType: 0xf6 }))).toBe('decimal');
  });

  it('tells blobs from text by the binary character set', () => {
    expect(toMysqlTypeName(field({ columnType: 0xfc, characterSet: 63 }))).toBe('blob');
    expect(toMysqlTypeName(field({ columnType: 0xfc, characterSet: 255 }))).toBe('text');
  });

  it('prefers the extended type name MariaDB sends', () => {
    expect(toMysqlTypeName(field({ columnType: 0xfe, extendedTypeName: 'uuid' }))).toBe('uuid');
  });

  it('leaves a column without a code unnamed', () => {
    expect(toMysqlTypeName(field({}))).toBeUndefined();
  });
});

describe('toColumnTypes', () => {
  it('drops the N suffix tedious adds to nullable fixed types', () => {
    const metadata = [
      { colName: 'id', type: { name: 'IntN' } },
      { colName: 'name', type: { name: 'NVarChar' } },
      { colName: 'at', type: { name: 'DateTime2' } },
    ];
    expect(toColumnTypes(metadata)).toEqual(['int', 'nvarchar', 'datetime2']);
  });
});
