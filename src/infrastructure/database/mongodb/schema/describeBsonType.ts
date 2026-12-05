import { Binary, Decimal128, Long, ObjectId } from 'mongodb';

type Constructor = abstract new (...args: never[]) => unknown;

const CLASS_TYPES: readonly (readonly [Constructor, string])[] = [
  [ObjectId, 'objectId'],
  [Date, 'date'],
  [Binary, 'binData'],
  [Long, 'long'],
  [Decimal128, 'decimal'],
];

// The type names of the $type operator, so a column shows what MongoDB itself calls the values.
export function describeBsonType(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'int' : 'double';
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return typeof value === 'string' ? 'string' : 'bool';
  }
  if (Array.isArray(value)) {
    return 'array';
  }
  return CLASS_TYPES.find(([type]) => value instanceof type)?.[1] ?? 'object';
}
