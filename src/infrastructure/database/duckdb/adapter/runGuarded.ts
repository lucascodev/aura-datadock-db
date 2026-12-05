import { DuckDbQueryError } from '../errors/DuckDbQueryError';
import { locateDuckDbError } from './locateDuckDbError';

// The message keeps its first line; where the error is goes to the results panel as an offset.
export async function runGuarded<Result>(sql: string, run: () => Promise<Result>): Promise<Result> {
  try {
    return await run();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new DuckDbQueryError(message.split('\n')[0], locateDuckDbError(sql, message));
  }
}
