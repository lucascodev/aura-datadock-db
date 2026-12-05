import { l10n } from '../../../../domain/i18n/translation/l10n';

const OPENERS = new Set(['{', '[']);
const CLOSERS = new Set(['}', ']']);
const WHITESPACE = /\s/;
// How much of the unexpected text the error quotes.
const SNIPPET_LENGTH = 20;

// Finds where the string that opens at a quote ends, past its escaped characters.
function skipString(text: string, quote: number): number {
  let position = quote + 1;
  while (position < text.length && text[position] !== '"') {
    position += text[position] === '\\' ? 2 : 1;
  }
  return position;
}

// The body of a request is one JSON object, or several one after the other as _bulk and _msearch take them.
// Each value is checked here, so a typo is reported before anything reaches the server.
export function splitJsonValues(text: string): string[] {
  const values: string[] = [];
  let depth = 0;
  let start = 0;
  for (let position = 0; position < text.length; position++) {
    const char = text[position];
    if (depth === 0 && !WHITESPACE.test(char) && !OPENERS.has(char)) {
      throw new Error(l10n.t('The body of a request is JSON, such as {"query": {"match_all": {}}}; found "{0}".', text.slice(position, position + SNIPPET_LENGTH).trim()));
    }
    if (char === '"') {
      position = skipString(text, position);
      continue;
    }
    if (OPENERS.has(char)) {
      start = depth === 0 ? position : start;
      depth++;
    } else if (CLOSERS.has(char) && --depth === 0) {
      values.push(text.slice(start, position + 1));
    }
  }
  if (depth !== 0) {
    throw new Error(l10n.t('The body of the request is missing a closing bracket.'));
  }
  return values;
}
