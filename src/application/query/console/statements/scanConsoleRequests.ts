import type { SqlStatement } from '../../model/SqlStatement';
import { readConsoleLines } from '../lines/readConsoleLines';
import type { ConsoleLine } from '../model/ConsoleLine';

function toStatement(text: string, lines: readonly ConsoleLine[]): SqlStatement | undefined {
  const content = lines.filter((line) => !line.isIgnorable);
  if (content.length === 0) {
    return undefined;
  }
  const first = content[0];
  const last = content[content.length - 1];
  const start = first.start + (first.text.length - first.text.trimStart().length);
  const end = last.start + last.text.trimEnd().length;
  const statement = text.slice(start, end);
  return { text: statement, sanitized: statement, start, end, terminatorEnd: end };
}

// Each request runs from its method line to the line before the next one; text before the first request is kept
// as a statement of its own, so running it says what is wrong instead of dropping it.
export function scanConsoleRequests(text: string): SqlStatement[] {
  const groups: ConsoleLine[][] = [[]];
  for (const line of readConsoleLines(text)) {
    if (line.isRequest) {
      groups.push([]);
    }
    groups[groups.length - 1].push(line);
  }
  return groups.flatMap((group) => toStatement(text, group) ?? []);
}
