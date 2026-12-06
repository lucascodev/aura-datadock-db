import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { l10n } from '../../../domain/i18n/translation/l10n';
import { readTarEntries } from '../archive/readTarEntries';
import { readZipEntries } from '../archive/readZipEntries';
import { writePackageFiles } from '../archive/writePackageFiles';
import type { DriverFile } from '../model/DriverFile';
import type { DriverUnpack } from '../model/DriverNativeSetup';
import type { DriverPackageEntry } from '../model/DriverPackageManifest';
import type { RuntimePlatform } from '../model/RuntimePlatform';
import { selectFitting } from '../platform/selectFitting';
import { relinkMachOLibrary } from './relinkMachOLibrary';

const EXECUTABLE_MODE = 0o755;

function unpackEntry(packageFolder: string, part: DriverUnpack): void {
  const entry = readZipEntries(readFileSync(join(packageFolder, part.archive))).find((candidate) => candidate.path === part.entry);
  if (!entry) {
    throw new Error(l10n.t('The driver archive {0} has no {1}.', part.archive, part.entry));
  }
  const target = join(packageFolder, part.target);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, entry.data);
  chmodSync(target, EXECUTABLE_MODE);
}

// What a native driver needs beyond its npm packages, for this system only: its build taken out of an archive it
// ships, the libraries of its vendor, which keep their first folder, and the links a macOS build needs.
export async function installNativeParts(entry: DriverPackageEntry, packageFolder: string, platform: RuntimePlatform, readFile: (file: DriverFile) => Promise<Buffer>): Promise<void> {
  selectFitting(entry.unpack, platform).forEach((part) => unpackEntry(packageFolder, part));
  for (const file of selectFitting(entry.files, platform)) {
    const data = await readFile(file);
    writePackageFiles(file.format === 'zip' ? readZipEntries(data) : readTarEntries(data), join(packageFolder, file.target), false);
  }
  selectFitting(entry.machOLinks, platform).forEach((link) => relinkMachOLibrary(packageFolder, link));
}
