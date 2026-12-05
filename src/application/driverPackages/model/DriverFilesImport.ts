/** What came of tarballs chosen by hand: the drivers they completed and the files that match no known tarball. */
export interface DriverFilesImport {
  readonly installed: readonly string[];
  readonly unknownFiles: readonly string[];
}
