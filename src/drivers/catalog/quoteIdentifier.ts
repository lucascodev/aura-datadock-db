import type { DriverId } from '../../domain/driver/model/DriverId';
import { getSqlDialect } from '../sql/getSqlDialect';

export function quoteIdentifier(kind: DriverId, identifier: string): string {
  const quote = getSqlDialect(kind).identifierQuote;
  return `${quote}${identifier.split(quote).join(quote + quote)}${quote}`;
}
