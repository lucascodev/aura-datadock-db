/** The machine a tarball must fit, in the terms of the os, cpu and libc fields of package.json. */
export interface RuntimePlatform {
  readonly os: string;
  readonly cpu: string;
  readonly libc?: 'glibc' | 'musl';
}
