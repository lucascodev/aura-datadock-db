import type { SnowflakeContext } from '../model/SnowflakeContext';
import { toSnowflakeName } from './toSnowflakeName';

const NAME = String.raw`("(?:[^"]|"")+"|[^\s;".]+)`;
const USE_STATEMENT = new RegExp(String.raw`^\s*use\s+(?:(warehouse|role|database|schema)\s+)?${NAME}(?:\.${NAME})?\s*;?\s*$`, 'i');

// What a USE statement changes. The SQL API runs each statement in a session of its own, so the adapter keeps the
// change and sends it with every later statement. USE alone names a database, and USE SCHEMA may name its database;
// a new database starts at its default schema.
export function readUseStatement(sql: string): SnowflakeContext | undefined {
  const match = USE_STATEMENT.exec(sql);
  if (!match) {
    return undefined;
  }
  const [, kind = 'database', first, second] = match;
  const target = kind.toLowerCase();
  if (second) {
    return target === 'warehouse' || target === 'role' ? undefined : { database: toSnowflakeName(first), schema: toSnowflakeName(second) };
  }
  if (target === 'warehouse') {
    return { warehouse: toSnowflakeName(first) };
  }
  if (target === 'role') {
    return { role: toSnowflakeName(first) };
  }
  return target === 'schema' ? { schema: toSnowflakeName(first) } : { database: toSnowflakeName(first), schema: undefined };
}
