export class SnowflakeQueryError extends Error {
  /** @param position 1-based offset of the error in the statement, which the results panel points at. */
  constructor(
    message: string,
    readonly position?: number,
  ) {
    super(message);
    this.name = 'SnowflakeQueryError';
  }
}
