import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../../../src/infrastructure/docker/discovery/parseEnv';
import { resolveCredentials } from '../../../../src/infrastructure/docker/discovery/resolveCredentials';

describe('parseEnv', () => {
  it('keeps values that contain equals signs', () => {
    expect(parseEnv(['A=1', 'URL=postgres://u:p@h/db?x=y'])).toEqual({ A: '1', URL: 'postgres://u:p@h/db?x=y' });
  });
});

describe('resolveCredentials for postgres', () => {
  it('uses the official image defaults', () => {
    expect(resolveCredentials('postgres', { POSTGRES_PASSWORD: 'secret' })).toEqual({
      user: 'postgres',
      password: 'secret',
      database: 'postgres',
    });
  });

  it('defaults the database to the user name', () => {
    const credentials = resolveCredentials('postgres', { POSTGRES_USER: 'app', POSTGRES_PASSWORD: 'x' });
    expect(credentials.database).toBe('app');
  });

  it('accepts trust authentication without password', () => {
    expect(resolveCredentials('postgres', { POSTGRES_HOST_AUTH_METHOD: 'trust' }).password).toBe('');
  });

  it('leaves the password undefined when it comes from a secret file', () => {
    expect(resolveCredentials('postgres', { POSTGRES_PASSWORD_FILE: '/run/secrets/db' }).password).toBeUndefined();
  });
});

describe('resolveCredentials for mysql', () => {
  it('prefers root when the root password is available', () => {
    const credentials = resolveCredentials('mysql', { MYSQL_ROOT_PASSWORD: 'root', MYSQL_USER: 'app', MYSQL_DATABASE: 'shop' });
    expect(credentials).toEqual({ user: 'root', password: 'root', database: 'shop' });
  });

  it('falls back to the application user', () => {
    const credentials = resolveCredentials('mysql', { MARIADB_USER: 'app', MARIADB_PASSWORD: 'pw' });
    expect(credentials).toEqual({ user: 'app', password: 'pw', database: undefined });
  });

  it('supports empty root password', () => {
    expect(resolveCredentials('mysql', { MYSQL_ALLOW_EMPTY_PASSWORD: 'yes' }).password).toBe('');
  });
});

describe('resolveCredentials for Bitnami images', () => {
  it('reads the POSTGRESQL_* variables, with the postgres database by default', () => {
    expect(resolveCredentials('postgres', { POSTGRESQL_USERNAME: 'app', POSTGRESQL_PASSWORD: 'pw' })).toEqual({ user: 'app', password: 'pw', database: 'postgres' });
    expect(resolveCredentials('postgres', { POSTGRESQL_PASSWORD: 'pw', POSTGRESQL_DATABASE: 'shop' })).toEqual({ user: 'postgres', password: 'pw', database: 'shop' });
  });

  it('uses the admin password when only the postgres user has one', () => {
    expect(resolveCredentials('postgres', { POSTGRESQL_POSTGRES_PASSWORD: 'admin' }).password).toBe('admin');
    expect(resolveCredentials('postgres', { POSTGRESQL_USERNAME: 'app', POSTGRESQL_POSTGRES_PASSWORD: 'admin' }).password).toBeUndefined();
  });

  it('accepts an empty password when the image allows it', () => {
    expect(resolveCredentials('postgres', { ALLOW_EMPTY_PASSWORD: 'yes' }).password).toBe('');
    expect(resolveCredentials('mariadb', { ALLOW_EMPTY_PASSWORD: 'yes' })).toEqual({ user: 'root', password: '', database: undefined });
    expect(resolveCredentials('mysql', { ALLOW_EMPTY_PASSWORD: 'no' }).password).toBeUndefined();
  });

  it('uses the root user name the image was given', () => {
    expect(resolveCredentials('mysql', { MYSQL_ROOT_USER: 'admin', MYSQL_ROOT_PASSWORD: 'pw' })).toEqual({ user: 'admin', password: 'pw', database: undefined });
    expect(resolveCredentials('mariadb', { MARIADB_ROOT_USER: 'admin', MARIADB_ROOT_PASSWORD: 'pw' }).user).toBe('admin');
  });
});
