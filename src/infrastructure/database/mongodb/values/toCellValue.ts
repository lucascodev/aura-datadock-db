import { Binary, BSON, Decimal128, Double, Int32, Long, ObjectId } from 'mongodb';

// Values reach the grid, exports and charts as plain values: ObjectId as its hex text, dates in ISO form,
// binary as bytes, wide numbers as text that keeps every digit, and documents or arrays as relaxed Extended JSON.
export function toCellValue(value: unknown): unknown {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (value instanceof ObjectId) {
    return value.toHexString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (value instanceof Binary) {
    return Buffer.from(value.buffer);
  }
  if (value instanceof Long || value instanceof Decimal128) {
    return value.toString();
  }
  if (value instanceof Int32 || value instanceof Double) {
    return value.valueOf();
  }
  return BSON.EJSON.stringify(value, { relaxed: true });
}
