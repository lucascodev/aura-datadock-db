import type { ConnectionManager } from '../../../application/connections/lifecycle/ConnectionManager';
import type { SavedConnections } from '../../../application/connections/saved/SavedConnections';
import type { DriverPackageFiles } from '../../../application/driverPackages/ports/DriverPackageFiles';
import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import type { DatabaseAdapter } from '../../../domain/database/ports/DatabaseAdapter';

export interface ConnectionServices {
  readonly savedConnections: SavedConnections;
  readonly manager: ConnectionManager;
  readonly driverFiles: DriverPackageFiles;
  /** Opens an adapter able to download its driver, without counting it as a connection in the statistics. */
  openAdapter(target: ConnectionTarget): Promise<DatabaseAdapter>;
}
