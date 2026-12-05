import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../../drivers/sql/getSqlDialect';
import { listSqlDialects } from '../../../../drivers/sql/listSqlDialects';

export function buildServerSideCallPattern(kind?: DriverId): RegExp {
  const names = kind ? getSqlDialect(kind).serverSideFunctions : listSqlDialects().flatMap((dialect) => dialect.serverSideFunctions);
  return names.length > 0 ? new RegExp(`\\b(${names.join('|')})\\s*\\(`) : /$^/;
}
