import { OracleQueryError } from '../errors/OracleQueryError';

// Oracle adds a help link on the next line, and reports in offset where in the statement a parse error is.
export async function runOracleGuarded<Result>(run: () => Promise<Result>): Promise<Result> {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof Error)) {
      throw error;
    }
    const offset = (error as Error & { offset?: number }).offset;
    throw new OracleQueryError(error.message.split('\n')[0], offset && offset > 0 ? offset + 1 : undefined);
  }
}
