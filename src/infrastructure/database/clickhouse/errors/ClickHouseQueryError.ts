export class ClickHouseQueryError extends Error {
  /**
   * @param message the exception text, without the code prefix and the server version.
   * @param position 1-based offset of a syntax error in the statement, which the results panel points at.
   */
  constructor(
    message: string,
    readonly position?: number,
  ) {
    super(message);
    this.name = 'ClickHouseQueryError';
  }
}
