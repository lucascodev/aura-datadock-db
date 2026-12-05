import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { getDriver } from '../../../../drivers/catalog/getDriver';
import { getSqlDialect } from '../../../../drivers/sql/getSqlDialect';
import { l10n } from '../../../../domain/i18n/translation/l10n';

const EXPLAIN_PREFIX = /^\s*explain\b/i;

export function buildExplain(statement: string, kind: DriverId): string {
  if (EXPLAIN_PREFIX.test(statement)) {
    return statement;
  }
  const explained = getSqlDialect(kind).explain(statement);
  if (explained === undefined) {
    throw new Error(l10n.t('{0} cannot show the plan of a query here.', getDriver(kind).label));
  }
  return explained;
}
