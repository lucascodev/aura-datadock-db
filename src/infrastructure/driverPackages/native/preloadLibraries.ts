import { join } from 'node:path';
import { constants } from 'node:os';
import type { DriverPreload } from '../model/DriverNativeSetup';

// Keeps a library loaded after Node closes it; the value on Linux, which Node does not list among its constants.
const RTLD_NODELETE = 0x1000;
// Node loads the library, then finds it is not a Node module and says so; the library stays loaded all the same.
const NOT_A_NODE_MODULE = /did not self-register/i;

// A native module that names a library without a path finds it among the libraries already loaded, so loading each
// one by its full path first spares the system from looking for it, which on Linux only follows paths set at start.
export function preloadLibraries(packageFolder: string, parts: readonly DriverPreload[]): void {
  const flags = constants.dlopen.RTLD_NOW | constants.dlopen.RTLD_GLOBAL | RTLD_NODELETE;
  for (const part of parts) {
    try {
      process.dlopen({ exports: {} }, join(packageFolder, part.path), flags);
    } catch (error) {
      if (!NOT_A_NODE_MODULE.test(error instanceof Error ? error.message : String(error))) {
        throw error;
      }
    }
  }
}
