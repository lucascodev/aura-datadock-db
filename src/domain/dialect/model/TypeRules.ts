export interface TypeRules {
  readonly commonTypes: readonly string[];
  isBinaryType(dataType: string): boolean;
}
