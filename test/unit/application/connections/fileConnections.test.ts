import { describe, expect, it } from 'vitest';
import type { ConnectionInput } from '../../../../src/application/connections/model/ConnectionInput';
import { describeConnectionAddress } from '../../../../src/application/connections/display/describeConnectionAddress';
import { parseConnectionString } from '../../../../src/application/connections/saved/parseConnectionString';
import { toConnectionTarget } from '../../../../src/application/connections/saved/toConnectionTarget';
import { validateConnectionInput } from '../../../../src/application/connections/saved/validateConnectionInput';

const sqliteInput: ConnectionInput = {
  name: 'Shop',
  kind: 'sqlite',
  host: 'ignored.example.com',
  port: '',
  user: '',
  database: ' C:/data/shop.db ',
  tlsMode: 'verified',
  caFile: '',
  certFile: '',
  keyFile: '',
  credentialsFile: '',
  options: {},
  isReadOnly: false,
  usesSsh: true,
  sshHost: '',
  sshPort: '',
  sshUser: '',
  sshIdentityFile: '',
  sshJumpHost: '',
};

describe('file databases', () => {
  it('keeps only the path, with no host, port, TLS or tunnel', () => {
    const validation = validateConnectionInput(sqliteInput, []);
    expect(validation).toEqual({
      isValid: true,
      connection: { name: 'Shop', kind: 'sqlite', host: '', port: 0, user: '', database: 'C:/data/shop.db', tlsMode: 'off', isReadOnly: false },
    });
  });

  it('asks for the file and nothing a server would need', () => {
    const validation = validateConnectionInput({ ...sqliteInput, database: ' ' }, []);
    expect(validation.isValid ? {} : validation.errors).toEqual({ database: 'Choose the database file.' });
  });

  it('shows the path where a server shows its address, and is never remote', () => {
    const target = toConnectionTarget({ id: 'shop', name: 'Shop', kind: 'sqlite', host: '', port: 0, user: '', database: 'C:/data/shop.db', tlsMode: 'off', isReadOnly: false });
    expect(target).toMatchObject({ detail: 'C:/data/shop.db', isRemote: false });
    expect(describeConnectionAddress(target)).toBe('C:/data/shop.db');
    expect(describeConnectionAddress({ kind: 'postgres', host: 'db', port: 5432 })).toBe('db:5432');
  });

  it('reads a sqlite connection string', () => {
    expect(parseConnectionString('sqlite:///C:/data/shop.db')).toMatchObject({ kind: 'sqlite', database: 'C:/data/shop.db' });
  });
});
