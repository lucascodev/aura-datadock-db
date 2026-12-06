import type { DriverPlatformGate } from '../model/DriverPlatformGate';
import type { RuntimePlatform } from '../model/RuntimePlatform';

function allows(values: readonly string[] | undefined, value: string | undefined): boolean {
  if (!values || values.length === 0) {
    return true;
  }
  const denied = values.filter((entry) => entry.startsWith('!')).map((entry) => entry.slice(1));
  const allowed = values.filter((entry) => !entry.startsWith('!'));
  return value !== undefined && !denied.includes(value) && (allowed.length === 0 || allowed.includes(value));
}

// Native drivers publish one optional package per platform, marked with the os, cpu and libc fields of npm; files
// from outside npm and native setup steps are marked the same way.
export function fitsPlatform(part: DriverPlatformGate, platform: RuntimePlatform): boolean {
  return allows(part.os, platform.os) && allows(part.cpu, platform.cpu) && (platform.libc === undefined || allows(part.libc, platform.libc));
}
