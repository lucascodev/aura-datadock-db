import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { DriverPackageStore } from '../../../application/driverPackages/ports/DriverPackageStore';
import type { DriverPackageInfo } from '../../../domain/driverPackages/model/DriverPackageInfo';
import { l10n } from '../../../domain/i18n/translation/l10n';
import { readTarEntries } from '../archive/readTarEntries';
import { writePackageFiles } from '../archive/writePackageFiles';
import { DRIVER_PACKAGES } from '../constants/driverPackages';
import { computeIntegrity } from '../download/computeIntegrity';
import { downloadTarball } from '../download/downloadTarball';
import { DriverPackageIntegrityError } from '../errors/DriverPackageIntegrityError';
import type { DriverFilesImport } from '../../../application/driverPackages/model/DriverFilesImport';
import type { DriverFilesRemoval } from '../../../application/driverPackages/model/DriverFilesRemoval';
import type { DriverPackageFiles } from '../../../application/driverPackages/ports/DriverPackageFiles';
import type { DriverPackageEntry, DriverTarball } from '../model/DriverPackageManifest';
import type { DriverPackageStoreOptions } from '../model/DriverPackageStoreOptions';
import type { RuntimePlatform } from '../model/RuntimePlatform';
import { fitsPlatform } from '../platform/fitsPlatform';
import { selectFitting } from '../platform/selectFitting';
import { installNativeParts } from '../native/installNativeParts';
import { preloadLibraries } from '../native/preloadLibraries';
import { readRuntimePlatform } from '../platform/readRuntimePlatform';

const CACHE_FOLDER = 'cache';
const INSTALLED_MARKER = '.installed.json';
const REMOVAL_MARKER = '.remove-on-start';
// Windows refuses to delete a native library a process has loaded.
const IN_USE_CODES = new Set(['EPERM', 'EBUSY']);
// Room for the registry to compress a little differently than when the manifest measured the tarball.
const DOWNLOAD_SLACK_BYTES = 1024 * 1024;

type PinnedDownload = Pick<DriverTarball, 'integrity' | 'size'>;

// Each driver is installed in its own folder, <id>@<version>/node_modules, laid out as npm would so the library
// finds its dependencies; it is written to a staging folder and renamed only once complete. Tarballs are kept in a
// cache by checksum, which is also where tarballs chosen by hand go, for machines without internet.
export class FileDriverPackageStore implements DriverPackageStore, DriverPackageFiles {
  private readonly packages: readonly DriverPackageEntry[];
  private readonly platform: RuntimePlatform;

  constructor(private readonly options: DriverPackageStoreOptions) {
    this.packages = options.packages ?? DRIVER_PACKAGES;
    this.platform = options.platform ?? readRuntimePlatform();
  }

  // Files from outside npm count in the size, and their licenses are named with the one of the package.
  describe(packageId: string): DriverPackageInfo {
    const entry = this.entry(packageId);
    const files = selectFitting(entry.files, this.platform);
    const downloadBytes = [...this.tarballsOf(entry), ...files].reduce((total, part) => total + part.size, 0);
    return { id: entry.id, label: entry.label, version: entry.version, license: [entry.license, ...files.map((file) => file.license)].join(', '), downloadBytes };
  }

  async isInstalled(packageId: string): Promise<boolean> {
    const entry = this.entry(packageId);
    const marker = join(this.folderOf(entry), INSTALLED_MARKER);
    return existsSync(marker) && readFileSync(marker, 'utf8') === this.markerOf(entry);
  }

  async install(packageId: string): Promise<void> {
    const entry = this.entry(packageId);
    const staging = `${this.folderOf(entry)}.staging-${randomUUID()}`;
    try {
      for (const tarball of this.tarballsOf(entry)) {
        writePackageFiles(readTarEntries(await this.readPinned(tarball, this.registryUrlOf(tarball), `${tarball.name}@${tarball.version}`)), join(staging, 'node_modules', tarball.name));
      }
      await installNativeParts(entry, join(staging, 'node_modules', entry.packageName), this.platform, (file) => this.readPinned(file, file.url, file.url));
      writeFileSync(join(staging, INSTALLED_MARKER), this.markerOf(entry));
      rmSync(this.folderOf(entry), { recursive: true, force: true });
      renameSync(staging, this.folderOf(entry));
    } finally {
      rmSync(staging, { recursive: true, force: true });
    }
  }

  require(packageId: string): unknown {
    const entry = this.entry(packageId);
    preloadLibraries(join(this.folderOf(entry), 'node_modules', entry.packageName), selectFitting(entry.preload, this.platform));
    return createRequire(join(this.folderOf(entry), 'package.json'))(entry.packageName);
  }

  async importTarballs(paths: readonly string[]): Promise<DriverFilesImport> {
    const byIntegrity = new Map(this.packages.flatMap((entry) => [...entry.tarballs, ...(entry.files ?? [])]).map((part) => [part.integrity, part]));
    const unknownFiles = paths.filter((path) => {
      const data = readFileSync(path);
      const tarball = byIntegrity.get(computeIntegrity(data));
      if (tarball) {
        this.keepInCache(tarball, data);
      }
      return !tarball;
    });
    const installed: string[] = [];
    for (const entry of this.packages.filter((candidate) => this.isCached(candidate))) {
      if (!(await this.isInstalled(entry.id))) {
        await this.install(entry.id);
        installed.push(entry.label);
      }
    }
    return { installed, unknownFiles };
  }

  removeAll(): DriverFilesRemoval {
    try {
      rmSync(this.options.root, { recursive: true, force: true });
      return 'removed';
    } catch (error) {
      if (!IN_USE_CODES.has((error as NodeJS.ErrnoException).code ?? '')) {
        throw error;
      }
      writeFileSync(join(this.options.root, REMOVAL_MARKER), '');
      return 'nextStart';
    }
  }

  // Runs before any driver is loaded, to finish a removal that files in use put off.
  finishPendingRemoval(): void {
    if (existsSync(join(this.options.root, REMOVAL_MARKER))) {
      rmSync(this.options.root, { recursive: true, force: true });
    }
  }

  private entry(packageId: string): DriverPackageEntry {
    const entry = this.packages.find((candidate) => candidate.id === packageId);
    if (!entry) {
      throw new Error(l10n.t('No downloadable driver is known as {0}.', packageId));
    }
    return entry;
  }

  private tarballsOf(entry: DriverPackageEntry): DriverTarball[] {
    const fitting = this.fittingTarballsOf(entry);
    if (!fitting) {
      throw new Error(l10n.t('The {0} driver has no build for this system ({1}, {2}).', entry.label, this.platform.os, this.platform.cpu));
    }
    return fitting;
  }

  // A native driver that publishes builds for some platforms only has nothing to install on the others, and neither
  // does one whose vendor files exist for some platforms only.
  private fittingTarballsOf(entry: DriverPackageEntry): DriverTarball[] | undefined {
    const fitting = entry.tarballs.filter((tarball) => fitsPlatform(tarball, this.platform));
    const builds = entry.tarballs.filter((tarball) => tarball.os || tarball.cpu);
    const hasBuild = builds.length === 0 || builds.some((tarball) => fitting.includes(tarball));
    const hasFiles = !entry.files?.length || selectFitting(entry.files, this.platform).length > 0;
    return hasBuild && hasFiles ? fitting : undefined;
  }

  private isCached(entry: DriverPackageEntry): boolean {
    const fitting = this.fittingTarballsOf(entry);
    return fitting !== undefined && [...fitting, ...selectFitting(entry.files, this.platform)].every((part) => existsSync(this.cachePathOf(part)));
  }

  // A tarball or vendor file comes from the cache when it is there and intact, or is downloaded and checked first.
  private async readPinned(pinned: PinnedDownload, url: string, label: string): Promise<Buffer> {
    const cached = this.cachePathOf(pinned);
    if (existsSync(cached) && computeIntegrity(readFileSync(cached)) === pinned.integrity) {
      return readFileSync(cached);
    }
    const fetch = this.options.fetchTarball ?? downloadTarball;
    const data = await fetch(url, pinned.size + DOWNLOAD_SLACK_BYTES);
    if (computeIntegrity(data) !== pinned.integrity) {
      throw new DriverPackageIntegrityError(label);
    }
    this.keepInCache(pinned, data);
    return data;
  }

  private registryUrlOf(tarball: DriverTarball): string {
    return `${this.options.readRegistry().replace(/\/+$/, '')}/${tarball.path}`;
  }

  private keepInCache(pinned: PinnedDownload, data: Buffer): void {
    mkdirSync(join(this.options.root, CACHE_FOLDER), { recursive: true });
    writeFileSync(this.cachePathOf(pinned), data);
  }

  private cachePathOf(pinned: PinnedDownload): string {
    const digest = Buffer.from(pinned.integrity.replace(/^sha512-/, ''), 'base64').toString('hex');
    return join(this.options.root, CACHE_FOLDER, `${digest}.tgz`);
  }

  private folderOf(entry: DriverPackageEntry): string {
    return join(this.options.root, `${entry.id}@${entry.version}`);
  }

  // The marker names every tarball and vendor file installed, so a new version or another platform is installed again.
  private markerOf(entry: DriverPackageEntry): string {
    return JSON.stringify([...this.tarballsOf(entry), ...selectFitting(entry.files, this.platform)].map((part) => part.integrity));
  }
}
