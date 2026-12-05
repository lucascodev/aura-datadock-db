import type { LexicalRules } from './LexicalRules';
import type { LiteralRules } from './LiteralRules';
import type { StatementRules } from './StatementRules';
import type { TypeRules } from './TypeRules';

export interface SqlDialect extends LexicalRules, LiteralRules, StatementRules, TypeRules {
  readonly assistantName: string;
  readonly serverSideFunctions: readonly string[];
  /** Words that make a statement a write wherever they appear, beyond the ones every dialect shares. */
  readonly writeKeywords: readonly string[];
}
