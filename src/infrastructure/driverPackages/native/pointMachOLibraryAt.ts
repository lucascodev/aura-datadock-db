import { basename } from 'node:path';
import { l10n } from '../../../domain/i18n/translation/l10n';

const THIN_64 = 0xfeedfacf;
const FAT = 0xcafebabe;
const HEADER_64_SIZE = 32;
const FAT_ARCH_SIZE = 20;
const LOAD_COMMANDS = new Set([0xc, 0x80000018]);

// Rewrites, in one 64-bit image, every load command of the library named, whatever its folder, to the new path,
// padded with zeros: the command keeps its size, so the new path must fit where the old one was.
function rewriteImage(image: Buffer, library: string, newPath: string): void {
  if (image.readUInt32LE(0) !== THIN_64) {
    throw new Error(l10n.t('{0} is not a 64-bit macOS library.', library));
  }
  let offset = HEADER_64_SIZE;
  for (let index = 0; index < image.readUInt32LE(16); index++) {
    const [command, size] = [image.readUInt32LE(offset), image.readUInt32LE(offset + 4)];
    const nameOffset = offset + image.readUInt32LE(offset + 8);
    const name = image.toString('utf8', nameOffset, image.indexOf(0, nameOffset));
    if (LOAD_COMMANDS.has(command) && basename(name) === library && name !== newPath) {
      if (newPath.length >= offset + size - nameOffset) {
        throw new Error(l10n.t('The new path of {0} does not fit in its load command.', library));
      }
      image.fill(0, nameOffset, offset + size).write(newPath, nameOffset, 'utf8');
    }
    offset += size;
  }
}

// A universal file holds one image per processor, each rewritten in place; the copy returned leaves the input as is.
export function pointMachOLibraryAt(binary: Buffer, library: string, newPath: string): Buffer {
  const copy = Buffer.from(binary);
  if (copy.readUInt32BE(0) !== FAT) {
    rewriteImage(copy, library, newPath);
    return copy;
  }
  for (let index = 0; index < copy.readUInt32BE(4); index++) {
    const arch = 8 + index * FAT_ARCH_SIZE;
    const start = copy.readUInt32BE(arch + 8);
    rewriteImage(copy.subarray(start, start + copy.readUInt32BE(arch + 12)), library, newPath);
  }
  return copy;
}
