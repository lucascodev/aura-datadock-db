import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';

export function toSqlLiteral(kind: DriverId, value: unknown): string {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return String(value);
  }
  if (typeof value === 'boolean') {
    return getSqlDialect(kind).booleanLiteral(value);
  }
  if (Buffer.isBuffer(value)) {
    return getSqlDialect(kind).binaryLiteral(value.toString('hex'));
  }
  if (value instanceof Date) {
    return quoteString(kind, value.toISOString());
  }
  return quoteString(kind, typeof value === 'object' ? JSON.stringify(value) : String(value));
}

function quoteString(kind: DriverId, text: string): string {
  const { stringLiteralEscapesBackslash, unicodeStringPrefix } = getSqlDialect(kind);
  const escaped = stringLiteralEscapesBackslash ? text.replace(/\\/g, '\\\\') : text;
  return `${unicodeStringPrefix}'${escaped.replace(/'/g, "''")}'`;
}
