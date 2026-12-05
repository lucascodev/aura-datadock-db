import type { RuntimePlatform } from '../model/RuntimePlatform';

interface ProcessReportHeader {
  readonly glibcVersionRuntime?: string;
}

// On Linux, the C library decides between the glibc and the musl build of a native driver; Node reports glibc
// when it runs on it, and Alpine and other musl systems report nothing.
export function readRuntimePlatform(): RuntimePlatform {
  if (process.platform !== 'linux') {
    return { os: process.platform, cpu: process.arch };
  }
  const header = (process.report?.getReport() as { header?: ProcessReportHeader } | undefined)?.header;
  return { os: process.platform, cpu: process.arch, libc: header?.glibcVersionRuntime ? 'glibc' : 'musl' };
}
