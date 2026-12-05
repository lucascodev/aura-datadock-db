import type { DriverPackageEntry } from './DriverPackageManifest';
import type { RuntimePlatform } from './RuntimePlatform';

export interface DriverPackageStoreOptions {
  /** Folder of the downloaded drivers, inside the global storage of the extension. */
  readonly root: string;
  readRegistry(): string;
  readonly packages?: readonly DriverPackageEntry[];
  readonly platform?: RuntimePlatform;
  fetchTarball?(url: string, maxBytes: number): Promise<Buffer>;
}
