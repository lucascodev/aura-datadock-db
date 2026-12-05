import type { DatabaseAdapter } from '../../../domain/database/ports/DatabaseAdapter';
import type { StatementOutcome } from '../model/StatementOutcome';
import { describeQueryError } from './describeQueryError';

interface RunStatementsOptions {
  readonly maxRows: number;
  readonly signal?: AbortSignal;
}

export async function runStatements(
  runner: Pick<DatabaseAdapter, 'runQuery'>,
  statements: readonly string[],
  options: RunStatementsOptions,
): Promise<StatementOutcome[]> {
  const outcomes: StatementOutcome[] = [];

  for (const sql of statements) {
    if (options.signal?.aborted) {
      return outcomes;
    }
    const startedAt = Date.now();
    try {
      outcomes.push({ status: 'success', sql, result: await runner.runQuery(sql, options.maxRows) });
    } catch (error) {
      outcomes.push({ status: 'failure', sql, durationMs: Date.now() - startedAt, ...describeQueryError(error) });
      return outcomes;
    }
  }

  return outcomes;
}
