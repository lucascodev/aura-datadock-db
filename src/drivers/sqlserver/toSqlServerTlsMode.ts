import type { TlsMode } from '../../domain/connection/model/ConnectionTls';

const ENCRYPTED = new Set(['true', 'yes', 'mandatory', 'strict']);
const UNENCRYPTED = new Set(['false', 'no', 'optional']);
const TRUSTED = new Set(['true', 'yes']);

export function toSqlServerTlsMode(encrypt: string | undefined, trustServerCertificate: string | undefined): TlsMode | undefined {
  const value = encrypt?.toLowerCase();
  if (value !== undefined && UNENCRYPTED.has(value)) {
    return 'off';
  }
  if (value === undefined || !ENCRYPTED.has(value)) {
    return undefined;
  }
  return TRUSTED.has(trustServerCertificate?.toLowerCase() ?? '') ? 'required' : 'verified';
}
