/** A reply of the REST API laid out as a grid. */
export interface SearchRows {
  readonly columns: string[];
  readonly columnTypes?: (string | undefined)[];
  readonly rows: unknown[][];
  /** Set when the reply says more rows exist than it holds, as a SQL reply with a cursor. */
  readonly cursor?: string;
}
