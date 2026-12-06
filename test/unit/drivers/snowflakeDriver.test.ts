import { createHash, createPublicKey, createVerify, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isMissingPassword } from '../../../src/application/connections/readiness/isMissingPassword';
import { parseConnectionString } from '../../../src/application/connections/saved/parseConnectionString';
import { validateConnectionInput } from '../../../src/application/connections/saved/validateConnectionInput';
import type { ConnectionInput } from '../../../src/application/connections/model/ConnectionInput';
import { scanStatements } from '../../../src/application/query/analysis/statements/scanStatements';
import { classifyQuery } from '../../../src/application/query/analysis/classification/classifyQuery';
import { readQueryPlan } from '../../../src/application/query/plan/readQueryPlan';
import type { ConnectionTarget } from '../../../src/domain/connection/model/ConnectionTarget';
import { readSnowflakePrivateKey } from '../../../src/infrastructure/database/snowflake/auth/readSnowflakePrivateKey';
import { signSnowflakeJwt } from '../../../src/infrastructure/database/snowflake/auth/signSnowflakeJwt';
import { toSnowflakeAccount } from '../../../src/infrastructure/database/snowflake/auth/toSnowflakeAccount';
import { toSnowflakeError } from '../../../src/infrastructure/database/snowflake/client/toSnowflakeError';
import { readUseStatement } from '../../../src/infrastructure/database/snowflake/query/readUseStatement';
import { toSnowflakeName } from '../../../src/infrastructure/database/snowflake/query/toSnowflakeName';
import { toSnowflakeValue } from '../../../src/infrastructure/database/snowflake/values/toSnowflakeValue';

const input: ConnectionInput = {
  name: 'Warehouse',
  kind: 'snowflake',
  host: 'myorg-myaccount.snowflakecomputing.com',
  port: '443',
  user: 'analyst',
  database: 'SHOP',
  tlsMode: 'verified',
  caFile: '',
  certFile: '',
  keyFile: '',
  credentialsFile: '',
  options: { warehouse: 'compute_wh', role: ' ', schema: 'ignored' },
  isReadOnly: true,
  usesSsh: false,
  sshHost: '',
  sshPort: '',
  sshUser: '',
  sshIdentityFile: '',
  sshJumpHost: '',
};

const target = (changes: Partial<ConnectionTarget>): ConnectionTarget => ({
  id: 's', key: 'saved:s', name: 's', detail: '', source: 'saved', kind: 'snowflake', user: 'analyst', credentialSource: 'missing', isRemote: true, isReadOnly: true, tls: { mode: 'verified' }, ...changes,
});

describe('Snowflake driver', () => {
  it('names the account a key pair signs for, without its region or domain', () => {
    expect(toSnowflakeAccount('myorg-myaccount.snowflakecomputing.com')).toBe('MYORG-MYACCOUNT');
    expect(toSnowflakeAccount('xy12345.us-east-2.aws.snowflakecomputing.com')).toBe('XY12345');
    expect(toSnowflakeAccount('myorg-myaccount.privatelink.snowflakecomputing.com')).toBe('MYORG-MYACCOUNT');
  });

  it('signs a JWT that names the user and the fingerprint of the public key', () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const [header, claims, signature] = signSnowflakeJwt('MYORG-MYACCOUNT', 'analyst', privateKey, 1_000, 3600).split('.');
    expect(createVerify('RSA-SHA256').update(`${header}.${claims}`).verify(publicKey, Buffer.from(signature, 'base64url'))).toBe(true);
    const fingerprint = createHash('sha256').update(createPublicKey(privateKey).export({ type: 'spki', format: 'der' })).digest('base64');
    expect(JSON.parse(Buffer.from(claims, 'base64url').toString())).toEqual({ iss: `MYORG-MYACCOUNT.ANALYST.SHA256:${fingerprint}`, sub: 'MYORG-MYACCOUNT.ANALYST', iat: 1_000, exp: 4_600 });
  });

  it('opens a private key with its passphrase and explains a missing one', () => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase: 'secret' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
    const file = join(mkdtempSync(join(tmpdir(), 'snowflake-key-')), 'rsa_key.p8');
    writeFileSync(file, privateKey);
    expect(readSnowflakePrivateKey(file, 'secret').asymmetricKeyType).toBe('rsa');
    expect(() => readSnowflakePrivateKey(file, undefined)).toThrow('passphrase');
  });

  it('folds names written without quotes to upper case, as Snowflake keeps them', () => {
    expect(toSnowflakeName('compute_wh')).toBe('COMPUTE_WH');
    expect(toSnowflakeName('"Mixed ""Case"""')).toBe('Mixed "Case"');
  });

  it('keeps what a USE statement changes for the statements after it', () => {
    expect(readUseStatement('use warehouse reporting_wh;')).toEqual({ warehouse: 'REPORTING_WH' });
    expect(readUseStatement('USE ROLE "analyst"')).toEqual({ role: 'analyst' });
    expect(readUseStatement('USE SCHEMA shop.sales')).toEqual({ database: 'SHOP', schema: 'SALES' });
    expect(readUseStatement('USE SCHEMA raw')).toEqual({ schema: 'RAW' });
    expect(readUseStatement('use "Shop"')).toEqual({ database: 'Shop', schema: undefined });
    expect(readUseStatement('USE SECONDARY ROLES ALL')).toBeUndefined();
    expect(readUseStatement('SELECT 1')).toBeUndefined();
  });

  it('reads every value of the SQL API, which come as text', () => {
    expect(toSnowflakeValue({ name: 'id', type: 'fixed', scale: 0 }, '42')).toBe(42);
    expect(toSnowflakeValue({ name: 'big', type: 'fixed', scale: 0 }, '12345678901234567890')).toBe('12345678901234567890');
    expect(toSnowflakeValue({ name: 'price', type: 'fixed', scale: 2 }, '19.90')).toBe('19.90');
    expect(toSnowflakeValue({ name: 'ratio', type: 'real' }, '0.5')).toBe(0.5);
    expect(toSnowflakeValue({ name: 'ok', type: 'boolean' }, 'true')).toBe(true);
    expect(toSnowflakeValue({ name: 'day', type: 'date' }, '19723')).toBe('2024-01-01');
    expect(toSnowflakeValue({ name: 'at', type: 'time' }, '45296.123000000')).toBe('12:34:56.123');
    expect(toSnowflakeValue({ name: 'at', type: 'timestamp_ntz' }, '1704112496.500000000')).toBe('2024-01-01 12:34:56.5');
    expect(toSnowflakeValue({ name: 'at', type: 'timestamp_ltz' }, '1704112496.000000000')).toBe('2024-01-01 12:34:56 UTC');
    expect(toSnowflakeValue({ name: 'at', type: 'timestamp_tz' }, '1704112496.000000000 1260')).toBe('2024-01-01 09:34:56 -03:00');
    expect(toSnowflakeValue({ name: 'raw', type: 'binary' }, 'cafe')).toEqual(Buffer.from([0xca, 0xfe]));
    expect(toSnowflakeValue({ name: 'doc', type: 'variant' }, '{\n  "a": 1\n}')).toBe('{\n  "a": 1\n}');
    expect(toSnowflakeValue({ name: 'gone', type: 'text' }, null)).toBeNull();
  });

  it('points at the place of a compilation error in the statement', () => {
    const error = toSnowflakeError(422, { code: '001003', message: "SQL compilation error:\nsyntax error line 2 at position 5 unexpected 'FORM'." }, 'SELECT *\nFROM FORM orders');
    expect(error.message).toContain('(001003)');
    expect(error.position).toBe(9 + 5 + 1);
  });

  it('asks for a user, keeps the private key and only its own settings, and folds nothing it does not run', () => {
    const validation = validateConnectionInput({ ...input, credentialsFile: ' C:/keys/rsa_key.p8 ' }, []);
    expect(validation.isValid && validation.connection).toMatchObject({ credentialsFile: 'C:/keys/rsa_key.p8', options: { warehouse: 'compute_wh' } });
    expect(validateConnectionInput({ ...input, user: '' }, []).isValid).toBe(false);
  });

  it('needs a token unless a private key signs in', () => {
    expect(isMissingPassword(target({}))).toBe(true);
    expect(isMissingPassword(target({ credentialsFile: 'C:/keys/rsa_key.p8' }))).toBe(false);
  });

  it('reads the warehouse and role of a connection string', () => {
    const parsed = parseConnectionString('snowflake://analyst@myorg-myaccount.snowflakecomputing.com/SHOP?Warehouse=COMPUTE_WH&role=ANALYST');
    expect(parsed).toMatchObject({ kind: 'snowflake', host: 'myorg-myaccount.snowflakecomputing.com', port: '443', user: 'analyst', database: 'SHOP', options: { warehouse: 'COMPUTE_WH', role: 'ANALYST' } });
  });

  it('splits statements on // comments and $$ strings, and reads them as reads', () => {
    const statements = scanStatements('SELECT 1; // a comment; with a semicolon\nSELECT $$a;b$$;', 'snowflake');
    expect(statements.map((statement) => statement.text.trim())).toEqual(['SELECT 1', 'SELECT $$a;b$$']);
    expect(classifyQuery('SELECT * FROM orders // DROP TABLE x', 'snowflake').risk).toBe('read');
    expect(classifyQuery('CALL refresh_orders()', 'snowflake').risk).toBe('write');
  });

  it('draws the tabular plan as a tree with the bytes each step reads', () => {
    const columns = ['step', 'id', 'parent', 'operation', 'objects', 'alias', 'expressions', 'partitionsTotal', 'partitionsAssigned', 'bytesAssigned'];
    const rows = [
      [null, null, null, 'GlobalStats', null, null, null, 10, 4, 4000],
      [1, 0, null, 'Result', null, null, 'ORDERS.ID', null, null, null],
      [1, 1, 0, 'Filter', null, null, "ORDERS.STATUS = 'paid'", null, null, null],
      [1, 2, 1, 'TableScan', 'SHOP.PUBLIC.ORDERS', null, 'ID, STATUS', 10, 4, 4000],
    ];
    const plan = readQueryPlan({ columns, rows, truncated: false, durationMs: 1 });
    expect(plan?.details).toEqual(['Partitions 4 of 10', 'Bytes 4000']);
    const scan = plan?.children[0].children[0].children[0];
    expect(scan).toMatchObject({ operation: 'TableScan', relation: 'SHOP.PUBLIC.ORDERS', selfShare: 1 });
  });
});
