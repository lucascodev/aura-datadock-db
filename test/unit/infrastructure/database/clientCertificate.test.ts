import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { toMysqlSsl } from '../../../../src/infrastructure/database/mysql/adapter/toMysqlSsl';
import { toPostgresSsl } from '../../../../src/infrastructure/database/postgres/adapter/toPostgresSsl';

const folder = mkdtempSync(join(tmpdir(), 'datadock-client-cert-'));
const certFile = join(folder, 'client.crt');
const keyFile = join(folder, 'client.key');
writeFileSync(certFile, 'CERTIFICATE');
writeFileSync(keyFile, 'KEY');

afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe('client certificate in the TLS options', () => {
  it.each(['required', 'verified'] as const)('reaches Postgres and MySQL with TLS %s', (mode) => {
    expect(toPostgresSsl({ mode, certFile, keyFile })).toMatchObject({ cert: 'CERTIFICATE', key: 'KEY' });
    expect(toMysqlSsl({ mode, certFile, keyFile })).toMatchObject({ cert: 'CERTIFICATE', key: 'KEY' });
  });

  it('is left out without the pair', () => {
    expect(toPostgresSsl({ mode: 'required' })).toEqual({ rejectUnauthorized: false });
  });
});
