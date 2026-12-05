/** What a user is told before a driver is downloaded: which package, how big and under which license. */
export interface DriverPackageInfo {
  readonly id: string;
  readonly label: string;
  readonly version: string;
  readonly license: string;
  /** Bytes downloaded for this machine, the tarballs of other platforms left out. */
  readonly downloadBytes: number;
}
