type BackslashEscapes = 'all-strings' | 'escape-strings-only' | 'none';

export interface LexicalRules {
  readonly identifierQuote: string;
  readonly plainIdentifier: RegExp;
  readonly hasHashComments: boolean;
  readonly hasConditionalComments: boolean;
  readonly hasDollarQuotes: boolean;
  readonly hasBracketIdentifiers: boolean;
  /** A word that, alone on a line, ends a batch of statements, like GO in SQL Server tools. */
  readonly batchSeparator: string | undefined;
  readonly backslashEscapes: BackslashEscapes;
}
