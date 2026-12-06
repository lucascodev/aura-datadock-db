/** A file, folder or symbolic link read from a tar or zip archive, before it is written anywhere. */
export interface ArchiveEntry {
  readonly path: string;
  readonly type: 'file' | 'directory' | 'link';
  readonly mode: number;
  readonly data: Buffer;
  /** Where a link points, relative to the folder of the link. */
  readonly linkTarget?: string;
}
