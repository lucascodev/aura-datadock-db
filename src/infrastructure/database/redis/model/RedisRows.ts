/** A reply of the server laid out as a grid. */
export interface RedisRows {
  readonly columns: string[];
  readonly rows: unknown[][];
}
