import type { ErrorLocation } from '../../model/ErrorLocation';

// Turns a 1-based character offset into the line and column a caret can point at, as psql shows it.
export function locateErrorPosition(sql: string, position: number): ErrorLocation | undefined {
  if (!Number.isInteger(position) || position < 1 || position > sql.length + 1) {
    return undefined;
  }
  const before = sql.slice(0, position - 1);
  const lineStart = before.lastIndexOf('\n') + 1;
  const lineEnd = sql.indexOf('\n', lineStart);
  return {
    lineNumber: before.split('\n').length,
    lineText: sql.slice(lineStart, lineEnd === -1 ? undefined : lineEnd).replace(/\r$/, ''),
    column: position - 1 - lineStart,
  };
}
