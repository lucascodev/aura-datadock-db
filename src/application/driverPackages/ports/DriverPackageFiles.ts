import type { DriverFilesImport } from '../model/DriverFilesImport';
import type { DriverFilesRemoval } from '../model/DriverFilesRemoval';

/** The downloaded drivers as files: installed from tarballs chosen by hand, or all removed. */
export interface DriverPackageFiles {
  importTarballs(paths: readonly string[]): Promise<DriverFilesImport>;
  removeAll(): DriverFilesRemoval;
}
