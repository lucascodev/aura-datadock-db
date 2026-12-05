import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import type { DriverId } from '../../domain/driver/model/DriverId';
import { l10n } from '../../domain/i18n/translation/l10n';
import { getDriver } from '../catalog/getDriver';

// Every path that writes or reads SQL asks for the dialect here, so a database of documents fails loudly instead.
export function getSqlDialect(kind: DriverId): SqlDialect {
  const driver = getDriver(kind);
  if (driver.dataModel !== 'relational') {
    throw new Error(l10n.t('{0} does not use SQL.', driver.label));
  }
  return driver.dialect;
}
