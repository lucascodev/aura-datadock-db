import type { QueryClassification, QueryRisk } from '../../model/QueryClassification';
import type { RiskVerdict } from '../../model/RiskVerdict';
import { highestRisk } from './highestRisk';

// Text that cannot be read counts as a write: it will fail anyway, and a read-only connection must not try it.
function classifySafely(text: string, classify: (text: string) => RiskVerdict): RiskVerdict {
  try {
    return classify(text);
  } catch (error) {
    return { risk: 'write', reason: error instanceof Error ? error.message : String(error) };
  }
}

// For languages read by a parser, such as mongosh: each statement is parsed and judged on its own.
export function classifyParsedStatements(texts: readonly string[], classify: (text: string) => RiskVerdict): QueryClassification {
  const verdicts = texts.map((text) => classifySafely(text, classify));
  return {
    risk: verdicts.map((verdict) => verdict.risk).reduce<QueryRisk>(highestRisk, 'read'),
    reasons: verdicts.flatMap((verdict) => (verdict.reason ? [verdict.reason] : [])),
    statementCount: verdicts.length,
  };
}
