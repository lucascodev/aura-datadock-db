import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DriverPackages } from '../../../../src/application/driverPackages/loading/DriverPackages';
import type { DriverDownloadPrompt } from '../../../../src/application/driverPackages/ports/DriverDownloadPrompt';
import { computeIntegrity } from '../../../../src/infrastructure/driverPackages/download/computeIntegrity';
import { downloadTarball } from '../../../../src/infrastructure/driverPackages/download/downloadTarball';
import type { DriverPackageEntry, DriverTarball } from '../../../../src/infrastructure/driverPackages/model/DriverPackageManifest';
import { FileDriverPackageStore } from '../../../../src/infrastructure/driverPackages/store/FileDriverPackageStore';
import { makeTarball } from '../../../fixtures/makeTarball';

const roots: string[] = [];
const REGISTRY = 'https://registry.example.com/';

const driverTarball = makeTarball([
  { path: 'package/package.json', content: '{"name":"fake-driver","main":"index.js"}' },
  { path: 'package/index.js', content: "module.exports = { answer: require('fake-helper').value * 2 };" },
]);
const helperTarball = makeTarball([
  { path: 'package/package.json', content: '{"name":"fake-helper","main":"index.js"}' },
  { path: 'package/index.js', content: 'module.exports = { value: 21 };' },
]);
const thisPlatformTarball = makeTarball([{ path: 'package/binary.node', content: 'native build for win32' }]);
const otherPlatformTarball = makeTarball([{ path: 'package/index.js', content: 'never installed here' }]);

function tarball(name: string, data: Buffer, platform: Partial<DriverTarball> = {}): DriverTarball {
  return { name, version: '1.0.0', path: `${name}/-/${name}-1.0.0.tgz`, integrity: computeIntegrity(data), size: data.length, ...platform };
}

const fakeDriver: DriverPackageEntry = {
  id: 'fake',
  label: 'FakeDB',
  packageName: 'fake-driver',
  version: '1.0.0',
  license: 'MIT',
  tarballs: [tarball('fake-driver', driverTarball), tarball('fake-helper', helperTarball), tarball('fake-binary-win32', thisPlatformTarball, { os: ['win32'] }), tarball('fake-binary-darwin', otherPlatformTarball, { os: ['darwin'] })],
};

const files: Record<string, Buffer> = {
  'fake-driver': driverTarball,
  'fake-helper': helperTarball,
  'fake-binary-win32': thisPlatformTarball,
  'fake-binary-darwin': otherPlatformTarball,
};

function newStore(fetched: string[] = [], served: Record<string, Buffer> = files, packages = [fakeDriver]) {
  const root = mkdtempSync(join(tmpdir(), 'datadock-drivers-'));
  roots.push(root);
  const store = new FileDriverPackageStore({
    root,
    readRegistry: () => REGISTRY,
    packages,
    platform: { os: 'win32', cpu: 'x64' },
    fetchTarball: async (url) => {
      fetched.push(url);
      const name = url.slice(REGISTRY.length).split('/-/')[0];
      return served[name];
    },
  });
  return { store, root };
}

function prompt(answer: boolean): DriverDownloadPrompt & { asked: number } {
  return {
    asked: 0,
    async confirm() {
      this.asked += 1;
      return answer;
    },
    showProgress: (_info, task) => task(),
  };
}

afterEach(() => {
  roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true }));
});

describe('FileDriverPackageStore', () => {
  it('tells the size of what this system downloads, leaving other platforms out', () => {
    expect(newStore().store.describe('fake')).toEqual({ id: 'fake', label: 'FakeDB', version: '1.0.0', license: 'MIT', downloadBytes: driverTarball.length + helperTarball.length + thisPlatformTarball.length });
  });

  it('installs the tree of a driver and loads it, its dependencies found as npm would', async () => {
    const fetched: string[] = [];
    const { store } = newStore(fetched);
    expect(await store.isInstalled('fake')).toBe(false);
    await store.install('fake');
    expect(await store.isInstalled('fake')).toBe(true);
    expect(store.require('fake')).toEqual({ answer: 42 });
    expect(fetched).toEqual([`${REGISTRY}fake-driver/-/fake-driver-1.0.0.tgz`, `${REGISTRY}fake-helper/-/fake-helper-1.0.0.tgz`, `${REGISTRY}fake-binary-win32/-/fake-binary-win32-1.0.0.tgz`]);
  });

  it('refuses a tarball whose checksum does not match, and installs nothing', async () => {
    const { store } = newStore([], { ...files, 'fake-helper': makeTarball([{ path: 'package/index.js', content: 'tampered' }]) });
    await expect(store.install('fake')).rejects.toThrow('The file of fake-helper@1.0.0 does not match the checksum pinned by the extension');
    expect(await store.isInstalled('fake')).toBe(false);
  });

  it('installs from tarballs chosen by hand, without any download', async () => {
    const fetched: string[] = [];
    const { store, root } = newStore(fetched);
    const driverFile = join(root, 'driver.tgz');
    const helperFile = join(root, 'helper.tgz');
    const binaryFile = join(root, 'binary.tgz');
    const strayFile = join(root, 'stray.tgz');
    writeFileSync(driverFile, driverTarball);
    writeFileSync(helperFile, helperTarball);
    writeFileSync(binaryFile, thisPlatformTarball);
    writeFileSync(strayFile, makeTarball([{ path: 'package/x.js' }]));
    expect(await store.importTarballs([driverFile, helperFile])).toEqual({ installed: [], unknownFiles: [] });
    expect(await store.importTarballs([binaryFile, strayFile])).toEqual({ installed: ['FakeDB'], unknownFiles: [strayFile] });
    expect(store.require('fake')).toEqual({ answer: 42 });
    expect(fetched).toEqual([]);
  });

  it('says when a native driver has no build for this system', () => {
    const nativeOnly = { ...fakeDriver, tarballs: [tarball('fake-binary-darwin', otherPlatformTarball, { os: ['darwin'] })] };
    expect(() => newStore([], files, [nativeOnly]).store.describe('fake')).toThrow('The FakeDB driver has no build for this system (win32, x64).');
  });
  it('removes everything, or leaves the removal for the next start', () => {
    const { store, root } = newStore();
    writeFileSync(join(root, 'leftover'), 'x');
    store.finishPendingRemoval();
    expect(existsSync(join(root, 'leftover'))).toBe(true);
    expect(store.removeAll()).toBe('removed');
    expect(existsSync(root)).toBe(false);
  });
});

describe('DriverPackages', () => {
  it('asks once and downloads once, even when two connections need the driver together', async () => {
    const fetched: string[] = [];
    const consent = prompt(true);
    const packages = new DriverPackages(newStore(fetched).store, consent);
    const [first, second] = await Promise.all([packages.load('fake'), packages.load('fake')]);
    expect(first).toEqual({ answer: 42 });
    expect(second).toBe(first);
    expect(consent.asked).toBe(1);
    expect(fetched).toHaveLength(3);
  });

  it('downloads nothing when the user declines', async () => {
    const fetched: string[] = [];
    await expect(new DriverPackages(newStore(fetched).store, prompt(false)).load('fake')).rejects.toThrow('The FakeDB driver was not downloaded');
    expect(fetched).toEqual([]);
  });

  it('only loads installed drivers where nobody can be asked, as in the MCP server', async () => {
    const { store } = newStore();
    await expect(new DriverPackages(store).load('fake')).rejects.toThrow('The FakeDB driver is not installed yet');
    await store.install('fake');
    expect(await new DriverPackages(store).load('fake')).toEqual({ answer: 42 });
  });
});

describe('downloadTarball', () => {
  it('downloads only over HTTPS', async () => {
    await expect(downloadTarball('http://registry.example.com/a.tgz', 10)).rejects.toThrow('Drivers are downloaded only over HTTPS');
  });
});
