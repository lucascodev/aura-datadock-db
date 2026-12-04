import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import { getDriver } from '../../../drivers/catalog/getDriver';

export function isMissingPassword(target: ConnectionTarget): boolean {
  return target.password === undefined && getDriver(target.kind).authentication === 'password';
}
