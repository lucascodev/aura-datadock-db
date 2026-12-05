import type { TrinoError } from '../model/TrinoQueryResults';

export class TrinoQueryError extends Error {
  readonly errorName?: string;

  /** @param position 1-based offset of the error in the statement, which the results panel points at. */
  constructor(
    error: TrinoError,
    readonly position?: number,
  ) {
    super(error.message);
    this.name = 'TrinoQueryError';
    this.errorName = error.errorName;
  }
}
