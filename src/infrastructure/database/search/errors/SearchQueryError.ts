export class SearchQueryError extends Error {
  /** @param status HTTP status of the reply, such as 404 for an index that does not exist. */
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'SearchQueryError';
  }
}
