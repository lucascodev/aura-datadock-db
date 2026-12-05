import type { DriverPackageLoader } from '../../driverPackages/ports/DriverPackageLoader';

/** What an adapter receives besides its connection, for drivers whose library is downloaded on first use. */
export interface AdapterContext {
  readonly driverPackages: DriverPackageLoader;
}
