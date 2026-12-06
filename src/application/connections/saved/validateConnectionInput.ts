import type { ConnectionInput } from '../model/ConnectionInput';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { ConnectionFieldErrors, ConnectionValidation } from '../model/ConnectionValidation';
import { toConnection } from '../validation/toConnection';
import { validateHost } from '../validation/validateHost';
import { validateName } from '../validation/validateName';
import { validatePort } from '../validation/validatePort';
import { validateSsh } from '../validation/validateSsh';
import { validateUser } from '../validation/validateUser';
import { validateClientCertificate } from '../validation/validateClientCertificate';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { isFileDatabase } from '../../../drivers/connection/isFileDatabase';
import { signsInWithUser } from '../../../domain/driver/traits/rules/signsInWithUser';

function validateFileInput(input: ConnectionInput, takenNames: readonly string[]): ConnectionFieldErrors {
  return {
    name: validateName(input.name, takenNames),
    database: input.database.trim() ? undefined : l10n.t('Choose the database file.'),
  };
}

function validateNetworkInput(input: ConnectionInput, takenNames: readonly string[]): ConnectionFieldErrors {
  return {
    name: validateName(input.name, takenNames),
    host: validateHost(input.host, l10n.t('Enter the host of the database.')),
    port: validatePort(input.port, true),
    user: signsInWithUser(getDriver(input.kind).authentication) ? validateUser(input.user) : undefined,
    ...validateClientCertificate(input),
    ...(input.usesSsh ? validateSsh(input) : {}),
  };
}

export function validateConnectionInput(input: ConnectionInput, takenNames: readonly string[]): ConnectionValidation {
  const errors = isFileDatabase(input.kind) ? validateFileInput(input, takenNames) : validateNetworkInput(input, takenNames);
  const found = Object.fromEntries(Object.entries(errors).filter(([, message]) => message !== undefined));
  if (Object.keys(found).length > 0) {
    return { isValid: false, errors: found };
  }
  return { isValid: true, connection: toConnection(input) };
}
