import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { getDriver } from '../../../../drivers/catalog/getDriver';
import { l10n } from '../../../../domain/i18n/translation/l10n';

const EXPLAIN_PREFIX = /^\s*explain\b/i;

export function buildExplain(statement: string, kind: DriverId): string {
  if (EXPLAIN_PREFIX.test(statement)) {
    return statement;
  }
  const driver = getDriver(kind);
  const explained = driver.dialect.explain(statement);
  if (explained === undefined) {
    throw new Error(l10n.t('{0} cannot show the plan of a query here.', driver.label));
  }
  return explained;
}
