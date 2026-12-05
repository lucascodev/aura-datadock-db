import { describe, expect, it } from 'vitest';
import type { ConnectionTarget } from '../../../../src/domain/connection/model/ConnectionTarget';
import { toTediousConfig } from '../../../../src/infrastructure/database/sqlserver/config/toTediousConfig';

const target: ConnectionTarget = {
  id: 's',
  key: 's',
  name: 's',
  detail: 's',
  source: 'saved',
  kind: 'sqlserver',
  host: 'sql.example.com',
  port: 1433,
  user: 'app',
  password: 'pw',
  database: 'shop',
  credentialSource: 'secret-storage',
  isRemote: true,
  isReadOnly: false,
  tls: { mode: 'verified' },
};

describe('toTediousConfig', () => {
  it('signs in with a SQL Server login on the given port', () => {
    const config = toTediousConfig(target);
    expect(config.server).toBe('sql.example.com');
    expect(config.options).toMatchObject({ port: 1433, database: 'shop', encrypt: true, trustServerCertificate: false });
    expect(config.authentication).toEqual({ type: 'default', options: { userName: 'app', password: 'pw' } });
  });

  it('reaches a named instance through the SQL Browser, without the port', () => {
    const config = toTediousConfig({ ...target, host: 'sql.example.com\\SQLEXPRESS' });
    expect(config.server).toBe('sql.example.com');
    expect(config.options?.instanceName).toBe('SQLEXPRESS');
    expect(config.options?.port).toBeUndefined();
  });

  it('signs in with Windows when the user has a domain', () => {
    expect(toTediousConfig({ ...target, user: 'CORP\\ana' }).authentication).toEqual({
      type: 'ntlm',
      options: { domain: 'CORP', userName: 'ana', password: 'pw' },
    });
  });
});
