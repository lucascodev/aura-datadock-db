export interface ClickHouseBatch {
  readonly columns: readonly string[];
  readonly columnTypes: readonly string[];
  readonly rows: readonly (readonly unknown[])[];
}

export interface ClickHouseOutcome extends ClickHouseBatch {
  readonly truncated: boolean;
  /** Rows an INSERT wrote, from the summary ClickHouse sends in a header. */
  readonly writtenRows?: number;
}
