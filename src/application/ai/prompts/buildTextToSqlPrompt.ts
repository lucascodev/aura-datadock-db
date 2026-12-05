import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';
import type { AiRequest } from '../ports/AiProvider';

export function buildTextToSqlPrompt(kind: DriverId, schema: string, question: string): Omit<AiRequest, 'signal'> {
  return {
    system: [
      `You write ${getSqlDialect(kind).assistantName} queries for a developer.`,
      'Use only the tables and columns listed in the schema.',
      'Prefer read-only SELECT statements unless the developer explicitly asks to change data.',
      'Answer with the SQL only, no explanations and no markdown fences.',
      'If the request cannot be answered with the schema, answer with a single SQL comment explaining why.',
    ].join('\n'),
    prompt: `Schema:\n${schema}\n\nRequest:\n${question}`,
  };
}
