import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { l10n } from '../../../../domain/i18n/translation/l10n';

// A value with a semicolon, a brace or spaces at its ends goes in braces, the way the CLI driver reads such values.
function toValue(value: string): string {
  return /[;{}]|^\s|\s$/.test(value) ? `{${value.replace(/}/g, '}}')}}` : value;
}

// The keywords of the CLI driver of IBM. TLS checks the server against the CA file when one is set, or against the
// certificates the CLI driver trusts.
export function toDb2ConnectionString(target: ConnectionTarget): string {
  if (!target.database) {
    throw new Error(l10n.t('Enter the name of the Db2 database to connect to.'));
  }
  const keywords: [string, string | undefined][] = [
    ['DATABASE', target.database],
    ['HOSTNAME', target.host],
    ['PORT', String(target.port)],
    ['PROTOCOL', 'TCPIP'],
    ['UID', target.user],
    ['PWD', target.password ?? ''],
    ['SECURITY', target.tls.mode === 'off' ? undefined : 'SSL'],
    ['SSLServerCertificate', target.tls.mode === 'verified' ? target.tls.caFile : undefined],
  ];
  return keywords.filter((pair): pair is [string, string] => pair[1] !== undefined).map(([name, value]) => `${name}=${toValue(value)};`).join('');
}
