import { execFile } from 'node:child_process';

const LOOKUP_TIMEOUT_MS = 5000;

// The path of a command on the PATH, as where finds it on Windows and which elsewhere; undefined when missing.
export function findExecutable(command: string): Promise<string | undefined> {
  const lookup = process.platform === 'win32' ? 'where' : 'which';
  return new Promise((resolve) => {
    execFile(lookup, [command], { timeout: LOOKUP_TIMEOUT_MS, windowsHide: true }, (error, stdout) => {
      resolve(error ? undefined : stdout.split(/\r?\n/).map((line) => line.trim()).find(Boolean));
    });
  });
}
