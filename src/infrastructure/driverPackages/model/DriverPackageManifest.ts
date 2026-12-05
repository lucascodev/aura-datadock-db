/** One npm tarball of a driver, pinned by version and by the sha512 the npm registry publishes for it. */
export interface DriverTarball {
  readonly name: string;
  readonly version: string;
  /** Path of the tarball under the registry, as in @duckdb/node-api/-/node-api-1.2.0.tgz. */
  readonly path: string;
  readonly integrity: string;
  readonly size: number;
  readonly os?: readonly string[];
  readonly cpu?: readonly string[];
  readonly libc?: readonly string[];
}

/** A driver library and every package it needs, generated from package-lock.json by scripts/buildDriverManifest.mjs. */
export interface DriverPackageEntry {
  readonly id: string;
  readonly label: string;
  readonly packageName: string;
  readonly version: string;
  readonly license: string;
  readonly tarballs: readonly DriverTarball[];
}
