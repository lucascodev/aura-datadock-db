import { listDrivers } from '../catalog/listDrivers';

// Every extension a file database declares, so one dialog can open any of them.
export function listDatabaseFileExtensions(): string[] {
  return [...new Set(listDrivers().flatMap((driver) => driver.databaseFile?.extensions ?? []))];
}
