export interface DocumentOutcome {
  readonly columns: readonly string[];
  readonly rows: unknown[][];
  readonly affectedRows?: number;
  readonly truncated: boolean;
}
