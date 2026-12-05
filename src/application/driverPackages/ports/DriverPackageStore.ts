import type { DriverPackageInfo } from '../../../domain/driverPackages/model/DriverPackageInfo';

/** Where downloaded drivers are kept, checked and loaded from. */
export interface DriverPackageStore {
  describe(packageId: string): DriverPackageInfo;
  isInstalled(packageId: string): Promise<boolean>;
  install(packageId: string): Promise<void>;
  require(packageId: string): unknown;
}
