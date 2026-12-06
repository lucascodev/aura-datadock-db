import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import { requiresPassword } from '../../../domain/driver/traits/rules/requiresPassword';
import { getDriver } from '../../../drivers/catalog/getDriver';

export function isMissingPassword(target: ConnectionTarget): boolean {
  return target.password === undefined && requiresPassword(getDriver(target.kind).authentication, Boolean(target.credentialsFile));
}
