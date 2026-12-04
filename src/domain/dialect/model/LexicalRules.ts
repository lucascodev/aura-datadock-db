type BackslashEscapes = 'all-strings' | 'escape-strings-only';

export interface LexicalRules {
  readonly identifierQuote: string;
  readonly plainIdentifier: RegExp;
  readonly hasHashComments: boolean;
  readonly hasConditionalComments: boolean;
  readonly hasDollarQuotes: boolean;
  readonly backslashEscapes: BackslashEscapes;
}
