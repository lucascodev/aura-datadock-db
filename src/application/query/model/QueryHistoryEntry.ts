import type { DriverId } from '../../../domain/driver/model/DriverId';

export interface QueryHistoryEntry {
  readonly sql: string;
  readonly connectionKey: string;
  readonly connectionName: string;
  /** Missing in entries saved before the language of each database was known; those open as SQL. */
  readonly kind?: DriverId;
  readonly executedAt: number;
  readonly durationMs: number;
  readonly rowCount?: number;
  readonly errorMessage?: string;
}
