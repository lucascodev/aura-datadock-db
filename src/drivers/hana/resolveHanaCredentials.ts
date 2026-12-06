import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

const PASSWORD_FLAG = '--master-password';
const SYSTEM_USER = 'SYSTEM';

// HANA express takes the password of SYSTEM in its command, as --master-password Secret1 or --master-password=Secret1.
export function resolveHanaCredentials(_env: Readonly<Record<string, string>>, command: readonly string[]): ResolvedCredentials {
  const index = command.findIndex((arg) => arg === PASSWORD_FLAG || arg.startsWith(`${PASSWORD_FLAG}=`));
  const arg = command[index] ?? '';
  const password = arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : command[index + 1];
  return { user: SYSTEM_USER, password: index === -1 ? undefined : password };
}
