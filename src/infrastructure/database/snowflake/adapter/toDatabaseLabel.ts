import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { quoteIdentifier } from '../../../../drivers/catalog/quoteIdentifier';
import { getSqlDialect } from '../../../../drivers/sql/getSqlDialect';

// A database chosen in the tree becomes the database of a connection, which is read as SQL would read it: a name
// that is not all upper case keeps its quotes, so it is not folded to upper case.
export function toDatabaseLabel(kind: DriverId, name: string): string {
  return getSqlDialect(kind).plainIdentifier.test(name) ? name : quoteIdentifier(kind, name);
}
