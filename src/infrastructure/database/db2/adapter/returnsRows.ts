// Statements that give rows, or may, as CALL does with the result sets of a procedure; any other is run for the count
// of rows it changes.
const ROW_KEYWORDS = new Set(['select', 'with', 'values', 'call', 'xquery']);
const FIRST_WORD = /^(?:\s|--[^\n]*\n|\/\*[\s\S]*?\*\/|\()*(\w+)/;

export function returnsRows(sql: string): boolean {
  return ROW_KEYWORDS.has(FIRST_WORD.exec(sql)?.[1].toLowerCase() ?? '');
}
