import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readTarEntries } from '../../../../src/infrastructure/driverPackages/archive/readTarEntries';
import { writePackageFiles } from '../../../../src/infrastructure/driverPackages/archive/writePackageFiles';
import { fitsPlatform } from '../../../../src/infrastructure/driverPackages/platform/fitsPlatform';
import { makeTarball, paxPath } from '../../../fixtures/makeTarball';
import type { DriverTarball } from '../../../../src/infrastructure/driverPackages/model/DriverPackageManifest';

const folders: string[] = [];

function newFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'datadock-archive-'));
  folders.push(folder);
  return folder;
}

afterEach(() => {
  folders.splice(0).forEach((folder) => rmSync(folder, { recursive: true, force: true }));
});

describe('driver archives', () => {
  it('reads files, folders, pax long names and symbolic links', () => {
    const longName = `package/${'deep/'.repeat(30)}index.js`;
    const tarball = makeTarball([
      { path: 'package/lib', type: '5', mode: 0o755 },
      { path: 'package/lib/index.js', content: 'module.exports = 42;' },
      { path: 'PaxHeader', type: 'x', content: paxPath(longName) },
      { path: 'package/short-name.js', content: 'long' },
      { path: 'package/link', type: '2', linkTarget: 'lib/index.js' },
    ]);
    const entries = readTarEntries(tarball);
    expect(entries.map((entry) => [entry.path, entry.type])).toEqual([
      ['package/lib', 'directory'],
      ['package/lib/index.js', 'file'],
      [longName, 'file'],
      ['package/link', 'link'],
    ]);
    expect(entries[3].linkTarget).toBe('lib/index.js');
    expect(entries[1].data.toString()).toBe('module.exports = 42;');
  });

  it('writes a package under its folder, without the first folder npm adds', () => {
    const folder = newFolder();
    writePackageFiles(readTarEntries(makeTarball([{ path: 'package/lib/index.js', content: 'ok' }])), join(folder, 'pkg'));
    expect(readFileSync(join(folder, 'pkg', 'lib', 'index.js'), 'utf8')).toBe('ok');
  });

  it('refuses an entry that climbs out of its folder', () => {
    const folder = newFolder();
    const entries = readTarEntries(makeTarball([{ path: 'package/../../evil.js', content: 'x' }]));
    expect(() => writePackageFiles(entries, join(folder, 'pkg'))).toThrow('A driver archive tried to write outside its folder');
    expect(existsSync(join(folder, 'evil.js'))).toBe(false);
  });
});

describe('fitsPlatform', () => {
  const tarball: DriverTarball = { name: 'n', version: '1', path: 'p', integrity: 'i', size: 1 };

  it('takes a package without platform fields everywhere', () => {
    expect(fitsPlatform(tarball, { os: 'win32', cpu: 'x64' })).toBe(true);
  });

  it('matches os, cpu and, on Linux, the C library', () => {
    const glibc = { ...tarball, os: ['linux'], cpu: ['x64'], libc: ['glibc'] };
    expect(fitsPlatform(glibc, { os: 'linux', cpu: 'x64', libc: 'glibc' })).toBe(true);
    expect(fitsPlatform(glibc, { os: 'linux', cpu: 'x64', libc: 'musl' })).toBe(false);
    expect(fitsPlatform(glibc, { os: 'linux', cpu: 'arm64', libc: 'glibc' })).toBe(false);
    expect(fitsPlatform({ ...tarball, os: ['win32'], cpu: ['x64'] }, { os: 'win32', cpu: 'x64' })).toBe(true);
  });

  it('honors a platform written as excluded', () => {
    expect(fitsPlatform({ ...tarball, os: ['!win32'] }, { os: 'win32', cpu: 'x64' })).toBe(false);
    expect(fitsPlatform({ ...tarball, os: ['!win32'] }, { os: 'darwin', cpu: 'arm64' })).toBe(true);
  });
});
