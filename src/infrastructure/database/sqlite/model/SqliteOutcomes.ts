export interface SqliteQueryOutcome {
  readonly columns: readonly string[];
  readonly columnTypes: readonly (string | undefined)[];
  readonly rows: readonly (readonly unknown[])[];
  readonly truncated: boolean;
  readonly changes?: number;
}

export interface SqliteApplyOutcome {
  readonly changes: number;
  /** The first statement that changed another number of rows than expected; the save was rolled back. */
  readonly mismatch?: { readonly index: number; readonly changes: number };
}
