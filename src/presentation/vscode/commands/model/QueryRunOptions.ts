export interface QueryRunOptions {
  readonly opensAsChart?: boolean;
  /** Asks the database for its plan of each statement instead of running it. */
  readonly explains?: boolean;
}
