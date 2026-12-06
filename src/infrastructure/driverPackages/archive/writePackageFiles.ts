import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, relative, resolve, sep } from 'node:path';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { ArchiveEntry } from '../model/ArchiveEntry';

const EXECUTABLE_BITS = 0o111;

function insideFolder(path: string, entryPath: string): string {
  if (!path || path === '.') {
    return '';
  }
  if (isAbsolute(path) || path.split(sep).includes('..')) {
    throw new Error(l10n.t('A driver archive tried to write outside its folder: {0}', entryPath));
  }
  return path;
}

// npm puts every file under a first folder, usually "package/", which is replaced by the folder of the package; other
// archives, such as the CLI driver of IBM, keep their first folder.
function toRelativePath(entryPath: string, stripsFirstFolder: boolean): string {
  const parts = entryPath.replace(/\\/g, '/').split('/');
  return insideFolder(normalize((stripsFirstFolder ? parts.slice(1) : parts).join('/')), entryPath);
}

// A link becomes a copy of the file it points to, and only when that file is inside the folder; links to links are
// followed in a later pass, as their targets are written.
function copyLinkTargets(links: readonly { readonly target: string; readonly source: string }[], folder: string): void {
  let pending = links.filter(({ source }) => relative(folder, source).split(sep)[0] !== '..');
  for (let progressed = true; progressed && pending.length > 0; ) {
    const ready = pending.filter(({ source }) => existsSync(source) && statSync(source).isFile());
    ready.forEach(({ source, target }) => copyFileSync(source, target));
    progressed = ready.length > 0;
    pending = pending.filter((link) => !ready.includes(link));
  }
}

// Writes the files of one package; nothing in it runs, not even the install scripts npm would run.
export function writePackageFiles(entries: readonly ArchiveEntry[], folder: string, stripsFirstFolder = true): void {
  mkdirSync(folder, { recursive: true });
  const links: { target: string; source: string }[] = [];
  for (const entry of entries) {
    const relativePath = toRelativePath(entry.path, stripsFirstFolder);
    if (!relativePath) {
      continue;
    }
    const target = join(folder, relativePath);
    if (entry.type === 'directory') {
      mkdirSync(target, { recursive: true });
      continue;
    }
    mkdirSync(dirname(target), { recursive: true });
    if (entry.type === 'link') {
      links.push({ target, source: resolve(dirname(target), entry.linkTarget ?? '') });
      continue;
    }
    writeFileSync(target, entry.data, { mode: entry.mode & EXECUTABLE_BITS ? 0o755 : 0o644 });
  }
  copyLinkTargets(links, folder);
}
