import { join } from 'node:path';
import { DriverPackages } from '../../../application/driverPackages/loading/DriverPackages';
import { DEFAULT_DRIVER_REGISTRY } from '../../../infrastructure/driverPackages/constants/defaultDriverRegistry';
import { FileDriverPackageStore } from '../../../infrastructure/driverPackages/store/FileDriverPackageStore';
import { VsCodeDriverDownloadPrompt } from '../../../presentation/vscode/drivers/VsCodeDriverDownloadPrompt';
import type { HostEnvironment } from '../model/HostEnvironment';
import type { DriverPackageServices } from '../model/DriverPackageServices';

// Downloaded drivers live in the global storage, shared by every window and read by the MCP server too.
export function createDriverPackages(host: HostEnvironment): DriverPackageServices {
  const store = new FileDriverPackageStore({
    root: join(host.extension.globalStorageUri.fsPath, 'drivers'),
    readRegistry: () => host.config().get<string>('drivers.registry') || DEFAULT_DRIVER_REGISTRY,
  });
  store.finishPendingRemoval();
  return { adapterContext: { driverPackages: new DriverPackages(store, new VsCodeDriverDownloadPrompt()) }, files: store };
}
