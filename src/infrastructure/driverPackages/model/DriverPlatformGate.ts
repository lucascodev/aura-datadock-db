/** The machines a part of a driver is for, in the terms of the os, cpu and libc fields of package.json. */
export interface DriverPlatformGate {
  readonly os?: readonly string[];
  readonly cpu?: readonly string[];
  readonly libc?: readonly string[];
}
