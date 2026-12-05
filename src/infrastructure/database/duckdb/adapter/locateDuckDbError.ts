// DuckDB shows where an error is with the line and a caret under it:
//   LINE 1: SELECT 1 FROM FROM orders
//                         ^
// A long line is cut around the error and marked with "...".
const CARET_LINES = /LINE (\d+): (.*)\n( *)\^/;
const ELLIPSIS = '...';

export function locateDuckDbError(sql: string, message: string): number | undefined {
  const match = CARET_LINES.exec(message);
  if (!match) {
    return undefined;
  }
  const [, lineNumber, shown, indent] = match;
  const lines = sql.split('\n');
  const line = lines[Number(lineNumber) - 1] ?? '';
  const isCut = shown.startsWith(ELLIPSIS);
  const start = line.indexOf(shown.slice(isCut ? ELLIPSIS.length : 0).replace(/\.\.\.$/, ''));
  if (start === -1) {
    return undefined;
  }
  const column = start + indent.length - `LINE ${lineNumber}: `.length - (isCut ? ELLIPSIS.length : 0);
  const before = lines.slice(0, Number(lineNumber) - 1).reduce((length, text) => length + text.length + 1, 0);
  return before + column + 1;
}
