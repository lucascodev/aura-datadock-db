import type { TrinoError } from '../model/TrinoQueryResults';

// Trino points at a line and column; the results panel reads a 1-based offset into the statement, as pg reports it.
export function locateTrinoError(sql: string, error: TrinoError): number | undefined {
  const location = error.errorLocation;
  if (!location) {
    return undefined;
  }
  const before = sql.split('\n').slice(0, location.lineNumber - 1).reduce((length, line) => length + line.length + 1, 0);
  return before + location.columnNumber;
}
