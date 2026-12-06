import { inflateRawSync } from 'node:zlib';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { ArchiveEntry } from '../model/ArchiveEntry';

const END_OF_DIRECTORY = 0x06054b50;
const CENTRAL_HEADER = 0x02014b50;
const LOCAL_HEADER = 0x04034b50;
const END_RECORD_SIZE = 22;
const MAX_COMMENT_SIZE = 0xffff;
const STORED = 0;
const DEFLATED = 8;
// Sizes of 0xFFFFFFFF mean the real ones are in a ZIP64 record, which archives of drivers never need.
const ZIP64_MARKER = 0xffffffff;
const DEFAULT_MODE = 0o644;

function findEndOfDirectory(data: Buffer): number {
  const lowest = Math.max(0, data.length - END_RECORD_SIZE - MAX_COMMENT_SIZE);
  for (let offset = data.length - END_RECORD_SIZE; offset >= lowest; offset--) {
    if (data.readUInt32LE(offset) === END_OF_DIRECTORY) {
      return offset;
    }
  }
  throw new Error(l10n.t('A driver archive is not a valid zip file.'));
}

function readFileData(data: Buffer, localOffset: number, method: number, compressedSize: number): Buffer {
  if (data.readUInt32LE(localOffset) !== LOCAL_HEADER || compressedSize === ZIP64_MARKER) {
    throw new Error(l10n.t('A driver archive is not a valid zip file.'));
  }
  const start = localOffset + 30 + data.readUInt16LE(localOffset + 26) + data.readUInt16LE(localOffset + 28);
  const raw = data.subarray(start, start + compressedSize);
  if (method === STORED) {
    return Buffer.from(raw);
  }
  if (method === DEFLATED) {
    return inflateRawSync(raw);
  }
  throw new Error(l10n.t('A driver archive uses a zip compression that is not supported: {0}', method));
}

// Reads a zip archive from its central directory, the list at its end that names every entry, its size and where
// it starts. Entries are stored or deflated; the mode of a file comes from the Unix attributes when the zip has them.
export function readZipEntries(data: Buffer): ArchiveEntry[] {
  const end = findEndOfDirectory(data);
  const entries: ArchiveEntry[] = [];
  let offset = data.readUInt32LE(end + 16);
  for (let index = 0; index < data.readUInt16LE(end + 10); index++) {
    if (data.readUInt32LE(offset) !== CENTRAL_HEADER) {
      throw new Error(l10n.t('A driver archive is not a valid zip file.'));
    }
    const nameLength = data.readUInt16LE(offset + 28);
    const path = data.toString('utf8', offset + 46, offset + 46 + nameLength);
    const mode = (data.readUInt32LE(offset + 38) >>> 16) & 0o777;
    const isDirectory = path.endsWith('/');
    const fileData = isDirectory ? Buffer.alloc(0) : readFileData(data, data.readUInt32LE(offset + 42), data.readUInt16LE(offset + 10), data.readUInt32LE(offset + 20));
    entries.push({ path, type: isDirectory ? 'directory' : 'file', mode: mode || DEFAULT_MODE, data: fileData });
    offset += 46 + nameLength + data.readUInt16LE(offset + 30) + data.readUInt16LE(offset + 32);
  }
  return entries;
}
