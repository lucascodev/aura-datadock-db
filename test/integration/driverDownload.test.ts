import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { DEFAULT_DRIVER_REGISTRY } from '../../src/infrastructure/driverPackages/constants/defaultDriverRegistry';
import { DRIVER_PACKAGES } from '../../src/infrastructure/driverPackages/constants/driverPackages';
import { FileDriverPackageStore } from '../../src/infrastructure/driverPackages/store/FileDriverPackageStore';

// Downloads the real DuckDB driver from the npm registry, about 20 MB, so it runs only when asked for.
const isEnabled = process.env.DATADOCK_TEST_DRIVER_DOWNLOAD === '1';

interface DuckDbModule {
  DuckDBInstance: { create(path: string): Promise<{ connect(): Promise<{ runAndReadAll(sql: string): Promise<{ getRowObjects(): Record<string, unknown>[] }> }> }> };
}

describe.skipIf(!isEnabled)('downloading a driver from the npm registry', () => {
  const roots: string[] = [];
  const newRoot = () => {
    const root = mkdtempSync(join(tmpdir(), 'datadock-download-'));
    roots.push(root);
    return root;
  };
  let downloadedRoot = '';

  // Windows keeps the loaded DuckDB library locked until the test process ends, as it does in VS Code.
  afterAll(() => {
    roots.forEach((root) => new FileDriverPackageStore({ root, readRegistry: () => DEFAULT_DRIVER_REGISTRY }).removeAll());
  });

  it('downloads DuckDB, checks every tarball and runs a query with it', async () => {
    downloadedRoot = newRoot();
    const store = new FileDriverPackageStore({ root: downloadedRoot, readRegistry: () => DEFAULT_DRIVER_REGISTRY });
    await store.install('duckdb');
    const { DuckDBInstance } = store.require('duckdb') as DuckDbModule;
    const connection = await (await DuckDBInstance.create(':memory:')).connect();
    const reader = await connection.runAndReadAll('SELECT 42 AS answer');
    expect(reader.getRowObjects()).toEqual([{ answer: 42 }]);
  }, 300_000);

  it('refuses a tarball whose pinned checksum differs', async () => {
    const tampered = DRIVER_PACKAGES.map((entry) => ({
      ...entry,
      tarballs: entry.tarballs.map((tarball) => (tarball.name === 'detect-libc' ? { ...tarball, integrity: `sha512-${Buffer.alloc(64).toString('base64')}` } : tarball)),
    }));
    const store = new FileDriverPackageStore({ root: newRoot(), readRegistry: () => DEFAULT_DRIVER_REGISTRY, packages: tampered });
    await expect(store.install('duckdb')).rejects.toThrow('does not match the checksum pinned by the extension');
    expect(await store.isInstalled('duckdb')).toBe(false);
  }, 300_000);

  it('installs from the downloaded tarballs on a machine without internet', async () => {
    const cache = join(downloadedRoot, 'cache');
    const offline = new FileDriverPackageStore({
      root: newRoot(),
      readRegistry: () => DEFAULT_DRIVER_REGISTRY,
      fetchTarball: () => Promise.reject(new Error('No internet here')),
    });
    const result = await offline.importTarballs(readdirSync(cache).map((file) => join(cache, file)));
    expect(result).toEqual({ installed: ['DuckDB'], unknownFiles: [] });
    expect(await offline.isInstalled('duckdb')).toBe(true);
  }, 300_000);
});
