import type { SavedConnection } from '../../../domain/connection/model/SavedConnection';
import type { SshSettings } from '../../../domain/connection/model/SshSettings';
import type { ConnectionInput } from '../model/ConnectionInput';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { isFileDatabase } from '../../../drivers/connection/isFileDatabase';
import { acceptsCredentialsFile } from '../../../domain/driver/traits/rules/acceptsCredentialsFile';
import { toConnectionOptions } from './toConnectionOptions';

function optional(value: string): string | undefined {
  return value.trim() || undefined;
}

function toSsh(input: ConnectionInput): SshSettings {
  return {
    host: input.sshHost.trim(),
    port: input.sshPort.trim() ? Number(input.sshPort.trim()) : undefined,
    user: optional(input.sshUser),
    identityFile: optional(input.sshIdentityFile),
    jumpHost: optional(input.sshJumpHost),
  };
}

// A file database keeps only its path, in the database field: it has no host, port, user, TLS or tunnel.
function toFileConnection(input: ConnectionInput): Omit<SavedConnection, 'id'> {
  return { name: input.name.trim(), kind: input.kind, host: '', port: 0, user: '', database: input.database.trim(), tlsMode: 'off', isReadOnly: input.isReadOnly };
}

export function toConnection(input: ConnectionInput): Omit<SavedConnection, 'id'> {
  if (isFileDatabase(input.kind)) {
    return toFileConnection(input);
  }
  const driver = getDriver(input.kind);
  return {
    name: input.name.trim(),
    kind: input.kind,
    host: input.host.trim(),
    port: Number(input.port.trim()),
    user: input.user.trim(),
    database: optional(input.database),
    tlsMode: input.tlsMode,
    caFile: input.tlsMode === 'verified' ? optional(input.caFile) : undefined,
    certFile: input.tlsMode === 'off' ? undefined : optional(input.certFile),
    keyFile: input.tlsMode === 'off' ? undefined : optional(input.keyFile),
    credentialsFile: acceptsCredentialsFile(driver.authentication) ? optional(input.credentialsFile) : undefined,
    options: toConnectionOptions(driver.connectionOptions ?? [], input.options),
    isReadOnly: input.isReadOnly,
    ssh: input.usesSsh ? toSsh(input) : undefined,
  };
}
