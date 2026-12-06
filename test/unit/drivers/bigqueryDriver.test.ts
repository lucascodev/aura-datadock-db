import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { validateConnectionInput } from '../../../src/application/connections/saved/validateConnectionInput';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { readGoogleCredentials } from '../../../src/infrastructure/database/bigquery/auth/readGoogleCredentials';
import { requestAccessToken } from '../../../src/infrastructure/database/bigquery/auth/requestAccessToken';
import { toBigQueryValue } from '../../../src/infrastructure/database/bigquery/values/toBigQueryValue';
import { resolveCredentials } from '../../../src/infrastructure/docker/discovery/resolveCredentials';
import { orders } from '../../fixtures/shopSchema';

function tokenServer(): Promise<{ url: string; forms: URLSearchParams[]; close: () => void }> {
  const forms: URLSearchParams[] = [];
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => (body += chunk));
    request.on('end', () => {
      forms.push(new URLSearchParams(body));
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ access_token: 'token-1', expires_in: 3600 }));
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/token`, forms, close: () => server.close() })));
}

describe('BigQuery driver', () => {
  it('signs the JWT of a service account with its key and trades it for a token', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
    const server = await tokenServer();
    try {
      const token = await requestAccessToken({ type: 'service_account', client_email: 'bot@p.iam.gserviceaccount.com', private_key: privateKey, token_uri: server.url }, 1_000_000);
      expect(token).toEqual({ value: 'token-1', expiresAt: 1_000_000 + 3_600_000 });
      const assertion = server.forms[0].get('assertion') ?? '';
      const [header, claims, signature] = assertion.split('.');
      expect(createVerify('RSA-SHA256').update(`${header}.${claims}`).verify(publicKey, Buffer.from(signature, 'base64url'))).toBe(true);
      expect(JSON.parse(Buffer.from(claims, 'base64url').toString())).toEqual({ iss: 'bot@p.iam.gserviceaccount.com', scope: 'https://www.googleapis.com/auth/bigquery', aud: server.url, iat: 1000, exp: 4600 });
    } finally {
      server.close();
    }
  });

  it('reads service account keys and gcloud user credentials, and refuses other kinds', () => {
    const folder = mkdtempSync(join(tmpdir(), 'datadock-gcp-'));
    const key = join(folder, 'key.json');
    writeFileSync(key, JSON.stringify({ type: 'service_account', client_email: 'a', private_key: 'k', project_id: 'shop-prod' }));
    expect(readGoogleCredentials(key)).toMatchObject({ type: 'service_account', project_id: 'shop-prod' });
    const external = join(folder, 'external.json');
    writeFileSync(external, JSON.stringify({ type: 'external_account' }));
    expect(() => readGoogleCredentials(external)).toThrow('type external_account');
  });

  it('turns the cells of the API into values the grid shows', () => {
    expect(toBigQueryValue({ name: 'n', type: 'INTEGER' }, '42')).toBe(42);
    expect(toBigQueryValue({ name: 'n', type: 'INTEGER' }, '9007199254740993')).toBe('9007199254740993');
    expect(toBigQueryValue({ name: 'b', type: 'BOOLEAN' }, 'true')).toBe(true);
    expect(toBigQueryValue({ name: 't', type: 'TIMESTAMP' }, '1767323045123456')).toBe('2026-01-02T03:04:05.123Z');
    expect(toBigQueryValue({ name: 'x', type: 'BYTES' }, '3q0=')).toEqual(Buffer.from([0xde, 0xad]));
    expect(toBigQueryValue({ name: 'a', type: 'INTEGER', mode: 'REPEATED' }, [{ v: '1' }, { v: '2' }])).toBe('[1,2]');
    expect(toBigQueryValue({ name: 's', type: 'RECORD', fields: [{ name: 'city', type: 'STRING' }] }, { f: [{ v: 'Recife' }] })).toBe('{"city":"Recife"}');
    expect(toBigQueryValue({ name: 'n', type: 'STRING' }, null)).toBeNull();
  });

  it('finds the emulator with its project and casts filter values to the column type', () => {
    expect(findDriverByImage('ghcr.io/goccy/bigquery-emulator:0.8.1')?.id).toBe('bigquery');
    expect(resolveCredentials('bigquery', {}, ['--project=shop', '--port=9050'])).toEqual({ user: '', password: '', database: 'shop' });
    const { page } = buildTablePageQuery(orders, 'bigquery', { offset: 10, limit: 5, filters: [{ column: 'id', operator: 'equals', value: '3' }] });
    expect(page.sql).toBe('SELECT * FROM `public`.`orders` WHERE `id` = CAST(? AS integer) ORDER BY `id` LIMIT 5 OFFSET 10');
  });

  it('asks for a credentials file instead of a user, and keeps it with the connection', () => {
    const input = { name: 'Warehouse', kind: 'bigquery', host: 'bigquery.googleapis.com', port: '443', user: '', database: 'shop-prod', tlsMode: 'verified' as const, caFile: '', certFile: '', keyFile: '', credentialsFile: 'C:/keys/shop.json', options: {}, isReadOnly: true, usesSsh: false, sshHost: '', sshPort: '', sshUser: '', sshIdentityFile: '', sshJumpHost: '' };
    const validation = validateConnectionInput(input, []);
    expect(validation.isValid && validation.connection).toMatchObject({ kind: 'bigquery', database: 'shop-prod', credentialsFile: 'C:/keys/shop.json' });
    const postgres = validateConnectionInput({ ...input, kind: 'postgres', port: '5432' }, []);
    expect(postgres.isValid ? undefined : postgres.errors.user).toBe('Enter the user.');
  });
});
