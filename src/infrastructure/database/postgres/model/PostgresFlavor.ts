export interface PostgresFlavor {
  /** Reads an id of the current session, returned in a column named session_id. */
  readonly sessionIdSql: string;
  /** Cancels what the session given as $1 is running. */
  readonly cancelSessionSql: string;
  /** Catalog queries this database answers in its own way; the PostgreSQL ones serve for the rest. */
  readonly catalog?: { readonly listDatabasesSql?: string; readonly listColumnsSql?: string; readonly listIndexesSql?: string };
  /** Schemas that belong to the database itself, left out of the tree. */
  readonly hiddenNamespacePrefixes?: readonly string[];
  /** false when the server has no read-only session, so a read-only connection is protected by the extension alone. */
  readonly hasReadOnlySession?: boolean;
}
