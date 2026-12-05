import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, sep } from 'node:path';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { TarEntry } from '../model/TarEntry';

const EXECUTABLE_BITS = 0o111;

// npm puts every file under a first folder, usually "package/", which is replaced by the folder of the package.
function toRelativePath(entryPath: string): string | undefined {
  const [, ...rest] = entryPath.replace(/\\/g, '/').split('/');
  const relative = normalize(rest.join('/'));
  if (!relative || relative === '.') {
    return undefined;
  }
  if (isAbsolute(relative) || relative.split(sep).includes('..')) {
    throw new Error(l10n.t('A driver archive tried to write outside its folder: {0}', entryPath));
  }
  return relative;
}

// Writes the files of one package; nothing in it runs, not even the install scripts npm would run.
export function writePackageFiles(entries: readonly TarEntry[], folder: string): void {
  mkdirSync(folder, { recursive: true });
  for (const entry of entries) {
    const relative = toRelativePath(entry.path);
    if (!relative) {
      continue;
    }
    const target = join(folder, relative);
    if (entry.type === 'directory') {
      mkdirSync(target, { recursive: true });
      continue;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, entry.data, { mode: entry.mode & EXECUTABLE_BITS ? 0o755 : 0o644 });
  }
}
