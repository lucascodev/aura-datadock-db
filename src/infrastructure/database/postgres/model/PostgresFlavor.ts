export interface PostgresFlavor {
  /** Reads an id of the current session, returned in a column named session_id. */
  readonly sessionIdSql: string;
  /** Cancels what the session given as $1 is running. */
  readonly cancelSessionSql: string;
}
