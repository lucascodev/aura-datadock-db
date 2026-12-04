export interface LiteralRules {
  readonly stringLiteralEscapesBackslash: boolean;
  readonly caseInsensitiveLike: string;
  placeholder(position: number): string;
  binaryLiteral(hex: string): string;
  castToText(column: string): string;
}
