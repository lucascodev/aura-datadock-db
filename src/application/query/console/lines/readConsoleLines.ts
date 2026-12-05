import { COMMENT_LINE, REQUEST_LINE, TRIPLE_QUOTE } from '../constants/consoleSyntax';
import type { ConsoleLine } from '../model/ConsoleLine';

function countTripleQuotes(text: string): number {
  return text.split(TRIPLE_QUOTE).length - 1;
}

// A line inside a triple-quoted string is text of the string, even when it looks like a request or a comment.
export function readConsoleLines(text: string): ConsoleLine[] {
  const lines: ConsoleLine[] = [];
  let start = 0;
  let isInsideString = false;
  for (const line of text.split('\n')) {
    const content = line.replace(/\r$/, '');
    lines.push({
      text: content,
      start,
      isRequest: !isInsideString && REQUEST_LINE.test(content),
      isIgnorable: !isInsideString && (content.trim() === '' || COMMENT_LINE.test(content)),
    });
    isInsideString = countTripleQuotes(content) % 2 === 1 ? !isInsideString : isInsideString;
    start += line.length + 1;
  }
  return lines;
}
