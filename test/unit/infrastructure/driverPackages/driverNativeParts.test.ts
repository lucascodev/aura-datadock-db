import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { readZipEntries } from '../../../../src/infrastructure/driverPackages/archive/readZipEntries';
import { writePackageFiles } from '../../../../src/infrastructure/driverPackages/archive/writePackageFiles';
import { readTarEntries } from '../../../../src/infrastructure/driverPackages/archive/readTarEntries';
import { computeIntegrity } from '../../../../src/infrastructure/driverPackages/download/computeIntegrity';
import type { DriverPackageEntry } from '../../../../src/infrastructure/driverPackages/model/DriverPackageManifest';
import { pointMachOLibraryAt } from '../../../../src/infrastructure/driverPackages/native/pointMachOLibraryAt';
import { FileDriverPackageStore } from '../../../../src/infrastructure/driverPackages/store/FileDriverPackageStore';
import { makeTarball } from '../../../fixtures/makeTarball';
import { makeZip } from '../../../fixtures/makeZip';

const roots: string[] = [];
const REGISTRY = 'https://registry.example.com/';
const VENDOR_URL = 'https://vendor.example.com/cli/win.zip';

function newFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'datadock-native-'));
  roots.push(folder);
  return folder;
}

afterEach(() => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true })));

// A 64-bit Mach-O image with one load command naming a library by an absolute path, in a command of the given size.
function machO(path: string, commandSize: number): Buffer {
  const image = Buffer.alloc(32 + commandSize);
  image.writeUInt32LE(0xfeedfacf, 0);
  image.writeUInt32LE(1, 16);
  image.writeUInt32LE(commandSize, 20);
  image.writeUInt32LE(0xc, 32);
  image.writeUInt32LE(commandSize, 36);
  image.writeUInt32LE(24, 40);
  image.write(path, 32 + 24);
  return image;
}

describe('zip archives of drivers', () => {
  it('reads stored and deflated files with their folders', () => {
    const entries = readZipEntries(makeZip([{ path: 'build/', content: '' }, { path: 'build/a.node', content: 'binary', isStored: true }, { path: 'build/b.node', content: 'other '.repeat(50) }]));
    expect(entries.map((entry) => [entry.path, entry.type, entry.data.toString()])).toEqual([['build/', 'directory', ''], ['build/a.node', 'file', 'binary'], ['build/b.node', 'file', 'other '.repeat(50)]]);
    expect(entries[1].mode).toBe(0o755);
  });

  it('refuses a file that is not a zip', () => {
    expect(() => readZipEntries(Buffer.from('not a zip at all, but long enough to search'))).toThrow('not a valid zip');
  });

  it('keeps the first folder of a vendor archive, and turns links inside it into copies', () => {
    const folder = newFolder();
    const tarball = makeTarball([
      { path: 'clidriver/lib/libdb2.so.1', content: 'library' },
      { path: 'clidriver/lib/libdb2.so', type: '2', linkTarget: 'libdb2.so.1' },
      { path: 'clidriver/lib/escape', type: '2', linkTarget: '../../../etc/passwd' },
    ]);
    writePackageFiles(readTarEntries(tarball), join(folder, 'installer'), false);
    expect(readFileSync(join(folder, 'installer', 'clidriver', 'lib', 'libdb2.so'), 'utf8')).toBe('library');
    expect(existsSync(join(folder, 'installer', 'clidriver', 'lib', 'escape'))).toBe(false);
  });
});

describe('macOS builds that name a library by the path of the machine they were built on', () => {
  it('points the load command at a path next to the build, padding it with zeros', () => {
    const original = machO('/Users/builder/clidriver/lib/libdb2.dylib', 72);
    const rewritten = pointMachOLibraryAt(original, 'libdb2.dylib', '@loader_path/libdb2.dylib');
    expect(rewritten.toString('utf8', 56, 56 + 25)).toBe('@loader_path/libdb2.dylib');
    expect(rewritten.subarray(56 + 25, 32 + 72).every((byte) => byte === 0)).toBe(true);
    expect(original.toString('utf8', 56, 62)).toBe('/Users');
  });

  it('refuses a path that does not fit in the command', () => {
    expect(() => pointMachOLibraryAt(machO('/x/libdb2.dylib', 40), 'libdb2.dylib', '@loader_path/../../installer/clidriver/lib/libdb2.dylib')).toThrow('does not fit');
  });
});

describe('drivers with parts from outside npm', () => {
  const build = makeZip([{ path: 'build/Release/odbc_win.node', content: 'windows build' }, { path: 'build/Release/odbc_linux.node', content: 'linux build' }]);
  const driverTarball = makeTarball([
    { path: 'package/package.json', content: '{"name":"vendor-driver","main":"index.js"}' },
    { path: 'package/index.js', content: "module.exports = require('fs').readFileSync(__dirname + '/installer/clidriver/bin/cli.dll', 'utf8');" },
    { path: 'package/build.zip', content: build },
  ]);
  const vendorZip = makeZip([{ path: 'clidriver/bin/cli.dll', content: 'vendor library' }]);
  const entry: DriverPackageEntry = {
    id: 'vendor',
    label: 'VendorDB',
    packageName: 'vendor-driver',
    version: '1.0.0',
    license: 'MIT',
    tarballs: [{ name: 'vendor-driver', version: '1.0.0', path: 'vendor-driver/-/vendor-driver-1.0.0.tgz', integrity: computeIntegrity(driverTarball), size: driverTarball.length }],
    files: [
      { url: VENDOR_URL, integrity: computeIntegrity(vendorZip), size: vendorZip.length, format: 'zip', target: 'installer', license: 'Vendor license', os: ['win32'], cpu: ['x64'] },
      { url: 'https://vendor.example.com/cli/linux.tgz', integrity: computeIntegrity(gzipSync('x')), size: 1, format: 'tgz', target: 'installer', license: 'Vendor license', os: ['linux'], cpu: ['x64'] },
    ],
    unpack: [{ archive: 'build.zip', entry: 'build/Release/odbc_win.node', target: 'build/Release/odbc.node', os: ['win32'] }],
  };

  function newStore(platform = { os: 'win32', cpu: 'x64' }, fetched: string[] = []) {
    return new FileDriverPackageStore({
      root: newFolder(),
      readRegistry: () => REGISTRY,
      packages: [entry],
      platform,
      fetchTarball: async (url) => {
        fetched.push(url);
        return url === VENDOR_URL ? vendorZip : driverTarball;
      },
    });
  }

  it('names the vendor files in the size and the license asked about', () => {
    expect(newStore().describe('vendor')).toEqual({ id: 'vendor', label: 'VendorDB', version: '1.0.0', license: 'MIT, Vendor license', downloadBytes: driverTarball.length + vendorZip.length });
  });

  it('installs the build of this system out of the archive the package ships and the vendor files beside it', async () => {
    const fetched: string[] = [];
    const store = newStore({ os: 'win32', cpu: 'x64' }, fetched);
    await store.install('vendor');
    expect(store.require('vendor')).toBe('vendor library');
    expect(fetched).toEqual([`${REGISTRY}vendor-driver/-/vendor-driver-1.0.0.tgz`, VENDOR_URL]);
  });

  it('has no build on a system without vendor files', () => {
    expect(() => newStore({ os: 'linux', cpu: 'arm64' }).describe('vendor')).toThrow('has no build for this system');
  });
});
