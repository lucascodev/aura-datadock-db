import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { CliTool } from '../model/CliTool';

const LOOKUP_TIMEOUT_MS = 10_000;

// The folder of a Store package; Windows hides the folder of every package from a listing, so PowerShell asks for it.
function findPackageFolder(name: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `(Get-AppxPackage -Name '${name}' | Select-Object -First 1).InstallLocation`], { timeout: LOOKUP_TIMEOUT_MS, windowsHide: true }, (error, stdout) => {
      resolve(error ? undefined : stdout.trim() || undefined);
    });
  });
}

// The binary a desktop app keeps for its own use, as the Codex app does, when the app is installed.
export async function findAppBinary(app: CliTool['app']): Promise<string | undefined> {
  if (process.platform === 'darwin' && app?.macBinary) {
    return existsSync(app.macBinary) ? app.macBinary : undefined;
  }
  if (process.platform !== 'win32' || !app?.windowsPackage || !app.windowsBinary) {
    return undefined;
  }
  const folder = await findPackageFolder(app.windowsPackage);
  const binary = folder ? join(folder, ...app.windowsBinary) : undefined;
  return binary && existsSync(binary) ? binary : undefined;
}
