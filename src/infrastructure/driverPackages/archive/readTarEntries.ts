import { gunzipSync } from 'node:zlib';
import type { TarEntry } from '../model/TarEntry';

const BLOCK = 512;
const PAX_HEADER = 'x';
const PAX_GLOBAL_HEADER = 'g';
const GNU_LONG_NAME = 'L';
const FILE_TYPES = new Set(['0', '\0', '']);
const DIRECTORY_TYPE = '5';

function readText(block: Buffer, start: number, length: number): string {
  const field = block.subarray(start, start + length);
  const end = field.indexOf(0);
  return field.subarray(0, end === -1 ? field.length : end).toString('utf8');
}

function readOctal(block: Buffer, start: number, length: number): number {
  return parseInt(readText(block, start, length).trim() || '0', 8);
}

// A pax header holds records like "30 path=package/a/long/name.js\n"; only the path matters here.
function readPaxPath(data: Buffer): string | undefined {
  const match = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(data.toString('utf8'));
  return match?.[1];
}

function toEntry(header: Buffer, path: string, data: Buffer): TarEntry | undefined {
  const type = readText(header, 156, 1);
  if (FILE_TYPES.has(type)) {
    return { path, type: 'file', mode: readOctal(header, 100, 8), data };
  }
  return type === DIRECTORY_TYPE ? { path, type: 'directory', mode: readOctal(header, 100, 8), data } : undefined;
}

// Reads a gzipped ustar archive, as npm packs it. Links and devices are left out, so no entry can point outside the
// folder it is written to; long names come from pax or GNU headers.
export function readTarEntries(gzipped: Buffer): TarEntry[] {
  const archive = gunzipSync(gzipped);
  const entries: TarEntry[] = [];
  let longName: string | undefined;
  for (let offset = 0; offset + BLOCK <= archive.length; ) {
    const header = archive.subarray(offset, offset + BLOCK);
    if (header.every((byte) => byte === 0)) {
      break;
    }
    const size = readOctal(header, 124, 12);
    const data = archive.subarray(offset + BLOCK, offset + BLOCK + size);
    offset += BLOCK + Math.ceil(size / BLOCK) * BLOCK;
    const type = readText(header, 156, 1);
    if (type === PAX_HEADER || type === GNU_LONG_NAME) {
      longName = type === PAX_HEADER ? readPaxPath(data) : readText(data, 0, data.length);
      continue;
    }
    const prefix = readText(header, 345, 155);
    const entry = type === PAX_GLOBAL_HEADER ? undefined : toEntry(header, longName ?? (prefix ? `${prefix}/` : '') + readText(header, 0, 100), Buffer.from(data));
    longName = undefined;
    if (entry) {
      entries.push(entry);
    }
  }
  return entries;
}
