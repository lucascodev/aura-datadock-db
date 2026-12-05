import type { LiteralRules } from '../../domain/dialect/model/LiteralRules';

type StandardLiterals = Pick<LiteralRules, 'unicodeStringPrefix' | 'likeEscape' | 'booleanLiteral'>;

// Postgres and MySQL take a backslash as the default LIKE escape and keep Unicode in plain string literals.
export const standardLiteralRules: StandardLiterals = {
  unicodeStringPrefix: '',
  likeEscape: '',
  booleanLiteral: (value) => (value ? 'TRUE' : 'FALSE'),
};
