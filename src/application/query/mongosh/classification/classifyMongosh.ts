import type { QueryClassification, QueryRisk } from '../../model/QueryClassification';
import type { RiskVerdict } from '../../model/RiskVerdict';
import { highestRisk } from '../../analysis/classification/highestRisk';
import { parseMongoshStatement } from '../commands/parseMongoshStatement';
import { scanMongoshStatements } from '../statements/scanMongoshStatements';
import { classifyDocumentCommand } from './classifyDocumentCommand';

// Text that cannot be read counts as a write: it will fail anyway, and a read-only connection must not try it.
function classifyStatement(text: string): RiskVerdict {
  try {
    return classifyDocumentCommand(parseMongoshStatement(text));
  } catch (error) {
    return { risk: 'write', reason: error instanceof Error ? error.message : String(error) };
  }
}

export function classifyMongosh(text: string): QueryClassification {
  const verdicts = scanMongoshStatements(text).map((statement) => classifyStatement(statement.text));
  return {
    risk: verdicts.map((verdict) => verdict.risk).reduce<QueryRisk>(highestRisk, 'read'),
    reasons: verdicts.flatMap((verdict) => (verdict.reason ? [verdict.reason] : [])),
    statementCount: verdicts.length,
  };
}
