import { CassandraQueryError } from '../errors/CassandraQueryError';

// A syntax error starts with "line 1:7", the line and the 0-based column where CQL stopped reading.
const LINE_AND_COLUMN = /^line (\d+):(\d+)/;

function locate(cql: string, message: string): number | undefined {
  const match = LINE_AND_COLUMN.exec(message);
  if (!match) {
    return undefined;
  }
  const before = cql.split('\n').slice(0, Number(match[1]) - 1).reduce((length, line) => length + line.length + 1, 0);
  return before + Number(match[2]) + 1;
}

export async function runCassandraGuarded<Result>(cql: string, run: () => Promise<Result>): Promise<Result> {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof Error)) {
      throw error;
    }
    throw new CassandraQueryError(error.message, locate(cql, error.message));
  }
}
