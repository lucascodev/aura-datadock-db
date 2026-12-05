import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { listDrivers } from '../catalog/listDrivers';

export function listSqlDialects(): SqlDialect[] {
  return listDrivers().flatMap((driver) => (driver.dataModel === 'relational' ? [driver.dialect] : []));
}
