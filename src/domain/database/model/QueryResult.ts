export interface QueryResult {
  readonly columns: readonly string[];
  // Database type of each column, parallel to columns, where the driver reports one it can name.
  readonly columnTypes?: readonly (string | undefined)[];
  readonly rows: readonly (readonly unknown[])[];
  readonly affectedRows?: number;
  readonly truncated: boolean;
  readonly durationMs: number;
}
