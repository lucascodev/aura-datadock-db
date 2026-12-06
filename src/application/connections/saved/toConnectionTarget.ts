import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import type { SavedConnection } from '../../../domain/connection/model/SavedConnection';
import { isLocalHost } from '../guidance/isLocalHost';
import { l10n } from '../../../domain/i18n/translation/l10n';
import { isFileDatabase } from '../../../drivers/connection/isFileDatabase';

function describeDetail(connection: SavedConnection): string {
  if (isFileDatabase(connection.kind)) {
    return connection.database ?? '';
  }
  return connection.ssh ? l10n.t('{0} via SSH {1}', connection.host, connection.ssh.host) : connection.host;
}

export function toConnectionTarget(connection: SavedConnection): ConnectionTarget {
  const isFile = isFileDatabase(connection.kind);
  return {
    id: connection.id,
    key: `saved:${connection.id}`,
    name: connection.name,
    detail: describeDetail(connection),
    source: 'saved',
    kind: connection.kind,
    host: connection.host,
    port: connection.port,
    user: connection.user,
    database: connection.database,
    credentialsFile: connection.credentialsFile,
    options: connection.options,
    credentialSource: 'missing',
    isRemote: !isFile && (connection.ssh !== undefined || !isLocalHost(connection.host)),
    isReadOnly: connection.isReadOnly,
    tls: { mode: connection.tlsMode, caFile: connection.caFile, certFile: connection.certFile, keyFile: connection.keyFile },
    ssh: connection.ssh,
  };
}
