import type { DriverPackageFiles } from '../../../application/driverPackages/ports/DriverPackageFiles';
import type { AdapterContext } from '../../../domain/database/model/AdapterContext';

export interface DriverPackageServices {
  readonly adapterContext: AdapterContext;
  readonly files: DriverPackageFiles;
}
