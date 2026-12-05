import { describe, expect, it } from 'vitest';
import { readSqlServerValue } from '../../../../src/infrastructure/database/sqlserver/requests/readSqlServerValue';
import { formatSqlServerType } from '../../../../src/infrastructure/database/sqlserver/schema/formatSqlServerType';
import { toSqlServerSchema } from '../../../../src/infrastructure/database/sqlserver/schema/toSqlServerSchema';

const STORED = new Date(Date.UTC(2024, 0, 2, 3, 4, 5, 120));

function cell(type: string, value: unknown, scale?: number) {
  return { value, metadata: { colName: 'c', type: { name: type }, scale } };
}

describe('readSqlServerValue', () => {
  it('returns dates as stored, with the precision of the column', () => {
    expect(readSqlServerValue(cell('Date', STORED))).toBe('2024-01-02');
    expect(readSqlServerValue(cell('DateTime2', STORED, 0))).toBe('2024-01-02 03:04:05');
    expect(readSqlServerValue(cell('DateTime', STORED))).toBe('2024-01-02 03:04:05.120');
    expect(readSqlServerValue(cell('SmallDateTime', STORED))).toBe('2024-01-02 03:04:05');
    expect(readSqlServerValue(cell('Time', STORED, 2))).toBe('03:04:05.12');
    expect(readSqlServerValue(cell('DateTimeOffset', STORED, 0))).toBe('2024-01-02 03:04:05+00:00');
  });

  it('keeps the digits tedious reads past the millisecond', () => {
    const precise = Object.assign(new Date(STORED), { nanosecondsDelta: 0.0004567 });
    expect(readSqlServerValue(cell('DateTime2', precise, 7))).toBe('2024-01-02 03:04:05.1204567');
  });

  it('passes other values through', () => {
    expect(readSqlServerValue(cell('BigInt', '9007199254740993'))).toBe('9007199254740993');
    expect(readSqlServerValue(cell('Bit', true))).toBe(true);
    expect(readSqlServerValue(cell('NVarChar', null))).toBeNull();
  });
});

describe('formatSqlServerType', () => {
  it.each([
    [{ type_name: 'nvarchar', max_length: 240, precision: 0, scale: 0 }, 'nvarchar(120)'],
    [{ type_name: 'nvarchar', max_length: -1, precision: 0, scale: 0 }, 'nvarchar(max)'],
    [{ type_name: 'varchar', max_length: 20, precision: 0, scale: 0 }, 'varchar(20)'],
    [{ type_name: 'decimal', max_length: 9, precision: 10, scale: 2 }, 'decimal(10, 2)'],
    [{ type_name: 'datetime2', max_length: 8, precision: 27, scale: 7 }, 'datetime2(7)'],
    [{ type_name: 'int', max_length: 4, precision: 10, scale: 0 }, 'int'],
  ])('writes %o as %s', (column, expected) => {
    expect(formatSqlServerType(column)).toBe(expected);
  });
});

describe('toSqlServerSchema', () => {
  it('keeps only the query of a view, and the identity of a column', () => {
    const schema = toSqlServerSchema('dbo', {
      tables: [
        { table_name: 'orders', object_type: 'U', view_definition: null },
        { table_name: 'paid', object_type: 'V', view_definition: 'CREATE VIEW paid AS\n  SELECT id FROM orders' },
      ],
      columns: [
        { table_name: 'orders', column_name: 'id', type_name: 'int', max_length: 4, precision: 10, scale: 0, is_nullable: false, column_default: null, identity_seed: '1', identity_increment: '1', is_computed: false },
      ],
      foreignKeys: [],
      indexes: [{ table_name: 'orders', index_name: 'PK_orders', is_unique: true, is_primary_key: true, column_name: 'id' }],
    });
    expect(schema.tables[1]).toMatchObject({ kind: 'view', viewDefinition: 'SELECT id FROM orders' });
    expect(schema.tables[0].columns[0]).toMatchObject({ dataType: 'int', isPrimaryKey: true, generationClause: 'IDENTITY(1, 1)' });
    expect(schema.tables[0].primaryKey).toEqual(['id']);
  });
});
