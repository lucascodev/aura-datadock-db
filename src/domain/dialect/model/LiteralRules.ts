export interface LiteralRules {
  readonly stringLiteralEscapesBackslash: boolean;
  /** Written before a string literal so it keeps every character, like N in SQL Server. */
  readonly unicodeStringPrefix: string;
  readonly caseInsensitiveLike: string;
  /** Written after a LIKE pattern so a backslash escapes % and _. */
  readonly likeEscape: string;
  /** Compares a column only with a value of its own type, so a filter value is cast to the type of the column. */
  readonly isStrictlyTyped?: boolean;
  placeholder(position: number): string;
  booleanLiteral(value: boolean): string;
  binaryLiteral(hex: string): string;
  castToText(column: string): string;
}
