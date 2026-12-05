export interface ConsoleLine {
  readonly text: string;
  /** Offset of the first character of the line in the whole text. */
  readonly start: number;
  readonly isRequest: boolean;
  /** A comment or a blank line, outside any triple-quoted string. */
  readonly isIgnorable: boolean;
}
