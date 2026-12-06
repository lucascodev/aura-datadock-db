import type { DriverPlatformGate } from './DriverPlatformGate';

/** An archive a driver needs from outside npm, as the CLI driver of IBM for Db2, pinned by the sha512 measured when it
 * was added, since its publisher gives no checksum; it is unpacked into a folder of the installed package. */
export interface DriverFile extends DriverPlatformGate {
  readonly url: string;
  readonly integrity: string;
  readonly size: number;
  readonly format: 'zip' | 'tgz';
  /** The folder it is unpacked into, relative to the folder of the package. */
  readonly target: string;
  readonly license: string;
}
