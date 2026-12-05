import type { SqlServerColumnRow } from '../model/sqlserverSchemaRows';

const UNICODE_TYPES = new Set(['nchar', 'nvarchar']);
const SIZED_TYPES = new Set(['char', 'varchar', 'binary', 'varbinary', 'nchar', 'nvarchar']);
const EXACT_NUMERIC_TYPES = new Set(['decimal', 'numeric']);
const FRACTIONAL_SECOND_TYPES = new Set(['datetime2', 'time', 'datetimeoffset']);
const MAX_LENGTH = -1;
const BYTES_PER_UNICODE_CHARACTER = 2;

type TypeShape = Pick<SqlServerColumnRow, 'type_name' | 'max_length' | 'precision' | 'scale'>;

// sys.columns keeps the size apart from the type name, and in bytes for nchar and nvarchar.
export function formatSqlServerType(column: TypeShape): string {
  const type = column.type_name;
  if (SIZED_TYPES.has(type)) {
    const length = UNICODE_TYPES.has(type) ? column.max_length / BYTES_PER_UNICODE_CHARACTER : column.max_length;
    return `${type}(${column.max_length === MAX_LENGTH ? 'max' : length})`;
  }
  if (EXACT_NUMERIC_TYPES.has(type)) {
    return `${type}(${column.precision}, ${column.scale})`;
  }
  return FRACTIONAL_SECOND_TYPES.has(type) ? `${type}(${column.scale})` : type;
}
