export interface SqlServerOutcome {
  readonly columns: readonly string[];
  readonly rows: unknown[][];
  readonly rowCount: number;
  readonly truncated: boolean;
}
