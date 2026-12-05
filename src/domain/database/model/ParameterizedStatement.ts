
export type CellValue = string | null;

export interface ParameterizedStatement {
  readonly sql: string;
  readonly params: readonly CellValue[];
  readonly preview: string;
  readonly expectedRows?: number;
  /** Rows the adapter drops before returning a page, for query languages that cannot skip rows. */
  readonly skipRows?: number;
}
