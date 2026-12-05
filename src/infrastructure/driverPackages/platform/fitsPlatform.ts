import type { DriverTarball } from '../model/DriverPackageManifest';
import type { RuntimePlatform } from '../model/RuntimePlatform';

function allows(values: readonly string[] | undefined, value: string | undefined): boolean {
  if (!values || values.length === 0) {
    return true;
  }
  const denied = values.filter((entry) => entry.startsWith('!')).map((entry) => entry.slice(1));
  const allowed = values.filter((entry) => !entry.startsWith('!'));
  return value !== undefined && !denied.includes(value) && (allowed.length === 0 || allowed.includes(value));
}

// Native drivers publish one optional package per platform, marked with the os, cpu and libc fields of npm.
export function fitsPlatform(tarball: DriverTarball, platform: RuntimePlatform): boolean {
  return allows(tarball.os, platform.os) && allows(tarball.cpu, platform.cpu) && (platform.libc === undefined || allows(tarball.libc, platform.libc));
}
