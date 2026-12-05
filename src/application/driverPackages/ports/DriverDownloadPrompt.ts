import type { DriverPackageInfo } from '../../../domain/driverPackages/model/DriverPackageInfo';

/** Asks before a driver is downloaded and shows the download while it runs. */
export interface DriverDownloadPrompt {
  confirm(info: DriverPackageInfo): Promise<boolean>;
  showProgress<Result>(info: DriverPackageInfo, task: () => Promise<Result>): Promise<Result>;
}
