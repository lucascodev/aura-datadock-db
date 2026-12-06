/** What a statement gave: the columns, their types and rows of a query, or the rows a change touched. */
export interface Db2Outcome {
  readonly columns: string[];
  readonly columnTypes: string[];
  readonly rows: unknown[][];
  readonly truncated: boolean;
  readonly affectedRows?: number;
}
