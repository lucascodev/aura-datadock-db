export interface TrinoPage {
  readonly columns: readonly string[];
  readonly columnTypes: readonly string[];
  readonly rows: readonly (readonly unknown[])[];
  readonly updateCount?: number;
}

export interface TrinoOutcome extends TrinoPage {
  readonly truncated: boolean;
}
