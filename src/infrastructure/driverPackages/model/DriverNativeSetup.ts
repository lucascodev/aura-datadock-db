import type { DriverPlatformGate } from './DriverPlatformGate';

/** A file taken out of an archive the package ships, as the build of ibm_db for this system out of its build.zip. */
export interface DriverUnpack extends DriverPlatformGate {
  readonly archive: string;
  readonly entry: string;
  readonly target: string;
}

/** A library loaded by its full path before the driver, for systems that look for it by name only, as Linux does for
 * the libraries a native module needs. */
export interface DriverPreload extends DriverPlatformGate {
  readonly path: string;
}

/** A library that a macOS build names by a path of the machine it was built on, pointed instead at a link next to
 * the build, which leads to the library installed with the driver. */
export interface DriverMachOLink extends DriverPlatformGate {
  readonly binary: string;
  readonly library: string;
  readonly target: string;
}
