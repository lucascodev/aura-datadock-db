import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import type { DriverMachOLink } from '../model/DriverNativeSetup';
import { pointMachOLibraryAt } from './pointMachOLibraryAt';

// codesign ships with every macOS, unlike install_name_tool, which needs the developer tools.
const CODESIGN = '/usr/bin/codesign';

// The build looks for the library next to itself, where a link leads to the one installed with the driver. Editing
// the build breaks its signature, which Apple silicon requires, so it is signed again, ad hoc.
export function relinkMachOLibrary(packageFolder: string, link: DriverMachOLink): void {
  const binary = join(packageFolder, link.binary);
  writeFileSync(binary, pointMachOLibraryAt(readFileSync(binary), link.library, `@loader_path/${link.library}`));
  const linkPath = join(dirname(binary), link.library);
  rmSync(linkPath, { force: true });
  symlinkSync(relative(dirname(binary), join(packageFolder, link.target)), linkPath);
  execFileSync(CODESIGN, ['--force', '--sign', '-', binary]);
}
