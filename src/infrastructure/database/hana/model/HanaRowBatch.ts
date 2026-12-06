/** Some rows of a result read as a stream, with the columns they belong to. */
export interface HanaRowBatch {
  readonly columns: string[];
  readonly rows: unknown[][];
}
