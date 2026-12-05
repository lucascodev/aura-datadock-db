import type { DriverId } from '../../domain/driver/model/DriverId';
import { getDriver } from '../catalog/getDriver';

// A file database is opened from a path, kept in the database field, with no host, port, user, TLS or SSH.
export function isFileDatabase(kind: DriverId): boolean {
  return getDriver(kind).databaseFile !== undefined;
}
