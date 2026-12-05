import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../../drivers/sql/getSqlDialect';
import { listSqlDialects } from '../../../../drivers/sql/listSqlDialects';

const SHARED_WRITE_KEYWORDS = ['insert', 'update', 'delete', 'merge', 'upsert', 'truncate', 'drop', 'alter', 'create', 'into'];

export function buildWriteInsideReadPattern(kind?: DriverId): RegExp {
  const dialectKeywords = kind ? getSqlDialect(kind).writeKeywords : listSqlDialects().flatMap((dialect) => dialect.writeKeywords);
  return new RegExp(String.raw`\b(${[...SHARED_WRITE_KEYWORDS, ...dialectKeywords].join('|')})\b`);
}
