export interface MongoshToken {
  readonly kind: 'punctuation' | 'identifier' | 'string' | 'number' | 'regex';
  readonly value: string;
  /** The flags of a regular expression literal, such as "i". */
  readonly flags?: string;
  readonly position: number;
}
