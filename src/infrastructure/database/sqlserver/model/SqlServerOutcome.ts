export interface SqlServerOutcome {
  readonly columns: readonly string[];
  readonly columnTypes: readonly string[];
  readonly rows: unknown[][];
  readonly rowCount: number;
  readonly truncated: boolean;
}
