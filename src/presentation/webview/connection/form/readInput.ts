import type { ConnectionInput } from '../../../../application/connections/model/ConnectionInput';
import type { TlsMode } from '../../../../domain/connection/model/ConnectionTls';
import type { FormFields } from '../fields/FormFields';
import { isFileDatabase } from '../../../../drivers/connection/isFileDatabase';
import type { ConnectionFormControls } from '../model/ConnectionFormControls';

export function readInput(controls: ConnectionFormControls, fields: FormFields, options: Readonly<Record<string, string>>): ConnectionInput {
  return {
    name: fields.readText('name'),
    kind: controls.driverPicker.value,
    host: fields.readText('host'),
    port: fields.readText('port'),
    user: fields.readText('user'),
    database: fields.readText(isFileDatabase(controls.driverPicker.value) ? 'databaseFile' : 'database'),
    tlsMode: controls.tlsSelect.value as TlsMode,
    caFile: fields.readText('caFile'),
    certFile: fields.readText('certFile'),
    keyFile: fields.readText('keyFile'),
    credentialsFile: fields.readText('credentialsFile'),
    options,
    isReadOnly: controls.readOnlyCheckbox.checked,
    usesSsh: controls.usesSshCheckbox.checked,
    sshHost: fields.readText('sshHost'),
    sshPort: fields.readText('sshPort'),
    sshUser: fields.readText('sshUser'),
    sshIdentityFile: fields.readText('sshIdentityFile'),
    sshJumpHost: fields.readText('sshJumpHost'),
  };
}
