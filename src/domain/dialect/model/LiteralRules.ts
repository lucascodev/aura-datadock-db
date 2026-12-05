export interface LiteralRules {
  readonly stringLiteralEscapesBackslash: boolean;
  /** Written before a string literal so it keeps every character, like N in SQL Server. */
  readonly unicodeStringPrefix: string;
  readonly caseInsensitiveLike: string;
  /** Written after a LIKE pattern so a backslash escapes % and _. */
  readonly likeEscape: string;
  placeholder(position: number): string;
  booleanLiteral(value: boolean): string;
  binaryLiteral(hex: string): string;
  castToText(column: string): string;
}
