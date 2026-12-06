import type { DriverFile } from './DriverFile';
import type { DriverMachOLink, DriverPreload, DriverUnpack } from './DriverNativeSetup';
import type { DriverPlatformGate } from './DriverPlatformGate';

/** One npm tarball of a driver, pinned by version and by the sha512 the npm registry publishes for it. */
export interface DriverTarball extends DriverPlatformGate {
  readonly name: string;
  readonly version: string;
  /** Path of the tarball under the registry, as in @duckdb/node-api/-/node-api-1.2.0.tgz. */
  readonly path: string;
  readonly integrity: string;
  readonly size: number;
}

/** A driver library and every package it needs, generated from package-lock.json by scripts/buildDriverManifest.mjs. */
export interface DriverPackageEntry {
  readonly id: string;
  readonly label: string;
  readonly packageName: string;
  readonly version: string;
  readonly license: string;
  readonly tarballs: readonly DriverTarball[];
  readonly files?: readonly DriverFile[];
  readonly unpack?: readonly DriverUnpack[];
  readonly preload?: readonly DriverPreload[];
  readonly machOLinks?: readonly DriverMachOLink[];
}
