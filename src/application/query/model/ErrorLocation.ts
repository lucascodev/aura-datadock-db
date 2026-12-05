export interface ErrorLocation {
  readonly lineNumber: number;
  readonly lineText: string;
  // 0-based column of the error within lineText.
  readonly column: number;
}
