import type { BigQueryField } from '../model/BigQueryField';
import type { BigQueryCell } from '../model/BigQueryQueryReply';

const WHOLE_NUMBER_TYPES = new Set(['INTEGER', 'INT64']);
const DECIMAL_TYPES = new Set(['FLOAT', 'FLOAT64']);
const BOOLEAN_TYPES = new Set(['BOOLEAN', 'BOOL']);
const STRUCT_TYPES = new Set(['RECORD', 'STRUCT']);
const MICROSECONDS_PER_MS = 1000;

// A value inside a struct or an array, as plain JSON: rows of the API carry every scalar as text.
function toPlain(field: BigQueryField, value: unknown): unknown {
  if (value === null || value === undefined) {
    return null;
  }
  if (STRUCT_TYPES.has(field.type)) {
    const cells = (value as { readonly f: readonly BigQueryCell[] }).f;
    return Object.fromEntries((field.fields ?? []).map((child, index) => [child.name, toCell(child, cells[index]?.v)]));
  }
  const text = String(value);
  if (WHOLE_NUMBER_TYPES.has(field.type)) {
    return Number.isSafeInteger(Number(text)) ? Number(text) : text;
  }
  if (DECIMAL_TYPES.has(field.type)) {
    return Number(text);
  }
  if (BOOLEAN_TYPES.has(field.type)) {
    return text === 'true';
  }
  // Timestamps are asked for as whole microseconds since the epoch, so none is lost to floating point.
  return field.type === 'TIMESTAMP' ? new Date(Number(BigInt(text) / BigInt(MICROSECONDS_PER_MS))).toISOString() : text;
}

function toCell(field: BigQueryField, value: unknown): unknown {
  if (field.mode === 'REPEATED') {
    return ((value as readonly BigQueryCell[] | null) ?? []).map((item) => toPlain({ ...field, mode: 'NULLABLE' }, item.v));
  }
  return toPlain(field, value);
}

// The value of a column for the grid: scalars as values, wide numbers as text, bytes as bytes, and structs and arrays
// as their JSON.
export function toBigQueryValue(field: BigQueryField, value: unknown): unknown {
  if (field.type === 'BYTES' && field.mode !== 'REPEATED' && typeof value === 'string') {
    return Buffer.from(value, 'base64');
  }
  const cell = toCell(field, value);
  return typeof cell === 'object' && cell !== null ? JSON.stringify(cell) : cell;
}
