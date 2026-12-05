import { types } from 'cassandra-driver';

type Stringable = { toString(): string };

// The driver gives Long, BigDecimal, Uuid and date classes of its own; the grid shows them as text, an integer a
// number holds as a number, and collections with their items shown the same way.
export function toDisplayValue(value: unknown): unknown {
  if (value === null || value === undefined || typeof value !== 'object' || Buffer.isBuffer(value)) {
    return value ?? null;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (value instanceof types.Long) {
    return Number.isSafeInteger(value.toNumber()) ? value.toNumber() : value.toString();
  }
  if (value instanceof types.Tuple) {
    return value.values().map(toDisplayValue);
  }
  if (Array.isArray(value)) {
    return value.map(toDisplayValue);
  }
  if (value instanceof Map || value instanceof Set) {
    return value instanceof Map ? Object.fromEntries([...value].map(([key, item]) => [String(key), toDisplayValue(item)])) : [...value].map(toDisplayValue);
  }
  const isPlain = Object.getPrototypeOf(value) === Object.prototype;
  return isPlain ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toDisplayValue(item)])) : (value as Stringable).toString();
}
