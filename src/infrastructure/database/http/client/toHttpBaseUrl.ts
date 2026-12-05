import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';

// Plain HTTP without TLS and HTTPS with it, on the port of the connection; an IPv6 host goes in brackets.
export function toHttpBaseUrl(target: ConnectionTarget): string {
  const scheme = target.tls.mode === 'off' ? 'http' : 'https';
  const host = target.host?.includes(':') ? `[${target.host}]` : target.host;
  return `${scheme}://${host}:${target.port}`;
}
