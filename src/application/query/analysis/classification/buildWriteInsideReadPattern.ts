import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { getDriver } from '../../../../drivers/catalog/getDriver';
import { listDrivers } from '../../../../drivers/catalog/listDrivers';

const SHARED_WRITE_KEYWORDS = ['insert', 'update', 'delete', 'merge', 'upsert', 'truncate', 'drop', 'alter', 'create', 'into'];

export function buildWriteInsideReadPattern(kind?: DriverId): RegExp {
  const dialectKeywords = kind ? getDriver(kind).dialect.writeKeywords : listDrivers().flatMap((driver) => driver.dialect.writeKeywords);
  return new RegExp(String.raw`\b(${[...SHARED_WRITE_KEYWORDS, ...dialectKeywords].join('|')})\b`);
}
