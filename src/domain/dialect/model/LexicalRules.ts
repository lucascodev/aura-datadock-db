type BackslashEscapes = 'all-strings' | 'escape-strings-only' | 'none';

export interface LexicalRules {
  readonly identifierQuote: string;
  readonly plainIdentifier: RegExp;
  readonly hasHashComments: boolean;
  /** Whether // starts a comment to the end of the line, as in Snowflake. */
  readonly hasDoubleSlashComments?: boolean;
  readonly hasConditionalComments: boolean;
  readonly hasDollarQuotes: boolean;
  readonly hasBracketIdentifiers: boolean;
  /** A word that, alone on a line, ends a batch of statements, like GO in SQL Server tools. */
  readonly batchSeparator: string | undefined;
  /** Statements that keep their semicolons and end only at the batch separator, like PL/SQL blocks ended by "/". */
  readonly blockStatementOpening?: RegExp;
  /** Statements whose body runs to the END of its BEGIN, keeping the semicolons inside, like a procedure in
   * SQLScript; triggers of MySQL work this way without being named. */
  readonly bodyStatementOpening?: RegExp;
  readonly backslashEscapes: BackslashEscapes;
}
