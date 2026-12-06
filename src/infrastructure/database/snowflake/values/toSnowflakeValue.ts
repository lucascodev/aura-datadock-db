import type { SnowflakeColumn } from '../model/SnowflakeColumn';
import type { SnowflakeCell } from '../model/SnowflakeReply';
import { toSnowflakeTime } from './toSnowflakeTime';

const TIME_TYPES = new Set(['date', 'time', 'timestamp_ltz', 'timestamp_ntz', 'timestamp_tz']);

// A whole number stays a number while it is exact; one wider, or one with decimals, keeps every digit as text.
function toFixed(column: SnowflakeColumn, text: string): number | string {
  return !column.scale && Number.isSafeInteger(Number(text)) ? Number(text) : text;
}

// The value of a cell for the grid: numbers and booleans as values, binary as bytes, dates and times as text, and
// VARIANT, OBJECT and ARRAY as the JSON Snowflake sent.
export function toSnowflakeValue(column: SnowflakeColumn, cell: SnowflakeCell): unknown {
  if (cell === null) {
    return null;
  }
  if (column.type === 'fixed') {
    return toFixed(column, cell);
  }
  if (column.type === 'real') {
    return Number(cell);
  }
  if (column.type === 'boolean') {
    return cell === 'true' || cell === '1';
  }
  if (column.type === 'binary') {
    return Buffer.from(cell, 'hex');
  }
  return TIME_TYPES.has(column.type) ? toSnowflakeTime(column.type, cell) : cell;
}
