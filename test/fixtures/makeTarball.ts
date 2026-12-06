import { gzipSync } from 'node:zlib';

export interface TarballFile {
  readonly path: string;
  readonly content?: string | Buffer;
  /** '0' file, '5' folder, '2' symbolic link, 'x' pax header that names the next entry. */
  readonly type?: '0' | '5' | '2' | 'x';
  readonly mode?: number;
  /** Where a symbolic link points. */
  readonly linkTarget?: string;
}

const BLOCK = 512;

function header(file: TarballFile, size: number): Buffer {
  const block = Buffer.alloc(BLOCK);
  block.write(file.path.slice(0, 100), 0, 'utf8');
  block.write(`${(file.mode ?? 0o644).toString(8).padStart(7, '0')}\0`, 100, 'ascii');
  block.write(`${size.toString(8).padStart(11, '0')}\0`, 124, 'ascii');
  block.write(file.type ?? '0', 156, 'ascii');
  block.write(file.linkTarget ?? '', 157, 'utf8');
  block.write('ustar\u000000', 257, 'ascii');
  return block;
}

// A gzipped ustar archive as npm packs it, with every path under package/ unless the test says otherwise.
export function makeTarball(files: readonly TarballFile[]): Buffer {
  const blocks = files.flatMap((file) => {
    const data = Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content ?? '', 'utf8');
    const padding = Buffer.alloc((BLOCK - (data.length % BLOCK)) % BLOCK);
    return [header(file, data.length), data, padding];
  });
  return gzipSync(Buffer.concat([...blocks, Buffer.alloc(BLOCK * 2)]));
}

/** A pax record, as "30 path=package/long/name.js\n", whose length counts itself. */
export function paxPath(path: string): string {
  const body = ` path=${path}\n`;
  let length = body.length + 1;
  while (`${length}${body}`.length !== length) {
    length += 1;
  }
  return `${length}${body}`;
}
