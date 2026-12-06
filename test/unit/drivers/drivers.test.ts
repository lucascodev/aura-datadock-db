import { describe, expect, it } from 'vitest';
import { detectDatabaseKind } from '../../../src/infrastructure/docker/discovery/detectDatabaseKind';
import { resolveCredentials } from '../../../src/infrastructure/docker/discovery/resolveCredentials';
import { findDriver } from '../../../src/drivers/catalog/findDriver';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { findDriverByScheme } from '../../../src/drivers/catalog/findDriverByScheme';
import { getDriver } from '../../../src/drivers/catalog/getDriver';
import { listDrivers } from '../../../src/drivers/catalog/listDrivers';
import { ADAPTER_FACTORIES } from '../../../src/infrastructure/database/constants/adapterFactories';
import { quoteIdentifier } from '../../../src/drivers/catalog/quoteIdentifier';
import { quoteTable } from '../../../src/drivers/catalog/quoteTable';

describe('driver catalog', () => {
  it('lists the supported drivers', () => {
    expect(listDrivers().map((driver) => driver.id)).toEqual(['postgres', 'mysql', 'mariadb', 'sqlserver', 'oracle', 'hana', 'db2', 'supabase', 'neon', 'alloydb', 'percona', 'aurora-mysql', 'aurora-postgresql', 'cockroachdb', 'yugabytedb', 'tidb', 'oceanbase', 'timescaledb', 'greenplum', 'risingwave', 'materialize', 'starrocks', 'doris', 'trino', 'clickhouse', 'bigquery', 'snowflake', 'cassandra', 'scylladb', 'sqlite', 'duckdb', 'mongodb', 'elasticsearch', 'opensearch', 'redis', 'valkey']);
  });

  it('has an adapter registered for every driver', () => {
    for (const driver of listDrivers()) {
      expect(ADAPTER_FACTORIES[driver.id], driver.id).toBeTypeOf('function');
    }
  });

  it.each(listDrivers().map((driver) => [driver.id, driver] as const))('%s has a complete description', (_id, driver) => {
    expect(driver.label.length).toBeGreaterThan(0);
    expect(driver.databaseFile !== undefined || driver.defaultPort > 0).toBe(true);
    expect(driver.connectionSchemes.length).toBeGreaterThan(0);
    expect(driver.dataModel !== 'relational' || driver.dialect.commonTypes.length > 0).toBe(true);
  });

  it('does not reuse a connection scheme between drivers', () => {
    const schemes = listDrivers().flatMap((driver) => driver.connectionSchemes);
    expect(new Set(schemes).size).toBe(schemes.length);
  });

  it('finds drivers by id, scheme and image', () => {
    expect(findDriver('mysql')?.label).toBe('MySQL');
    expect(findDriver('informix')).toBeUndefined();
    expect(findDriverByScheme('postgresql')?.id).toBe('postgres');
    expect(findDriverByImage('mariadb:11')?.id).toBe('mariadb');
    expect(findDriverByImage('redis:8.12.1')?.id).toBe('redis');
    expect(findDriverByImage('redis/redisinsight:2')).toBeUndefined();
  });

  it('fails clearly for an unknown driver', () => {
    expect(() => getDriver('informix')).toThrow(/Unknown database driver: informix/);
  });

  it('quotes identifiers with the quote of each driver', () => {
    expect(quoteIdentifier('postgres', 'a"b')).toBe('"a""b"');
    expect(quoteIdentifier('mysql', 'a`b')).toBe('`a``b`');
    expect(quoteTable('mariadb', { namespace: 'shop', name: 'orders' })).toBe('`shop`.`orders`');
  });

  it('detects MariaDB apart from MySQL, with the credentials of its image', () => {
    expect(detectDatabaseKind('mariadb:11')).toBe('mariadb');
    expect(resolveCredentials('mariadb', { MARIADB_ROOT_PASSWORD: 'pw', MARIADB_DATABASE: 'shop' })).toEqual({ user: 'root', password: 'pw', database: 'shop' });
  });

  it.each([
    ['cockroachdb/cockroach:v25.4.1', 'cockroachdb'],
    ['yugabytedb/yugabyte:2025.1.0.0-b1', 'yugabytedb'],
    ['pingcap/tidb:v8.5.4', 'tidb'],
    ['mcr.microsoft.com/mssql/server:2022-latest', 'sqlserver'],
    ['mcr.microsoft.com/azure-sql-edge:latest', 'sqlserver'],
    ['mongo:8', 'mongodb'],
    ['bitnami/mongodb:7.0', 'mongodb'],
    ['mongodb/mongodb-community-server:8.0-ubi9', 'mongodb'],
  ])('detects %s as %s, apart from the database it speaks like', (image, kind) => {
    expect(detectDatabaseKind(image)).toBe(kind);
  });

  it('reads the credentials of a CockroachDB container, root without a password by default', () => {
    expect(resolveCredentials('cockroachdb', {})).toEqual({ user: 'root', password: undefined, database: 'defaultdb' });
    expect(resolveCredentials('cockroachdb', { COCKROACH_USER: 'app', COCKROACH_PASSWORD: 'pw', COCKROACH_DATABASE: 'shop' })).toEqual({
      user: 'app',
      password: 'pw',
      database: 'shop',
    });
  });

  it('reads the credentials of a YugabyteDB container, with the defaults of yugabyted', () => {
    expect(resolveCredentials('yugabytedb', {})).toEqual({ user: 'yugabyte', password: 'yugabyte', database: 'yugabyte' });
    expect(resolveCredentials('yugabytedb', { YSQL_USER: 'app', YSQL_PASSWORD: 'pw', YSQL_DB: 'shop' })).toEqual({ user: 'app', password: 'pw', database: 'shop' });
  });

  it('opens TiDB and CockroachDB containers without asking for a password', () => {
    expect(resolveCredentials('tidb', { MYSQL_ROOT_PASSWORD: 'ignored' })).toEqual({ user: 'root' });
    expect(getDriver('tidb').authentication).toBe('optional');
    expect(getDriver('cockroachdb').authentication).toBe('optional');
    expect(getDriver('yugabytedb').authentication).toBe('password');
  });

  it('reads the administrator password of a SQL Server container, in either variable the image accepts', () => {
    expect(resolveCredentials('sqlserver', { MSSQL_SA_PASSWORD: 'pw' })).toEqual({ user: 'sa', password: 'pw' });
    expect(resolveCredentials('sqlserver', { SA_PASSWORD: 'old' })).toEqual({ user: 'sa', password: 'old' });
  });

  it('leaves the web interface of MongoDB out', () => {
    expect(detectDatabaseKind('mongo-express:1')).toBeUndefined();
  });

  it('reads the root user of the MongoDB images, and nothing when the server runs without authentication', () => {
    expect(resolveCredentials('mongodb', { MONGO_INITDB_ROOT_USERNAME: 'root', MONGO_INITDB_ROOT_PASSWORD: 'pw', MONGO_INITDB_DATABASE: 'shop' })).toEqual({
      user: 'root',
      password: 'pw',
      database: 'shop',
    });
    expect(resolveCredentials('mongodb', { MONGODB_ROOT_PASSWORD: 'pw', MONGODB_DATABASE: 'shop' })).toEqual({ user: 'root', password: 'pw', database: 'shop' });
    expect(resolveCredentials('mongodb', {})).toEqual({ user: '', database: undefined });
    expect(getDriver('mongodb')).toMatchObject({ dataModel: 'document', authentication: 'optional', defaultPort: 27017 });
  });
});
