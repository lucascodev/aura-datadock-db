import type { SqlStatement } from '../../model/SqlStatement';

// Lines starting with # or //, outside any command, are comments.
const COMMENT = /^\s*(#|\/\/)/;

// Each line holds one command, as in redis-cli; blank lines and comments are left out.
export function scanRedisCommands(text: string): SqlStatement[] {
  const statements: SqlStatement[] = [];
  let start = 0;
  for (const line of text.split('\n')) {
    const content = line.replace(/\r$/, '');
    if (content.trim() !== '' && !COMMENT.test(content)) {
      const from = start + (content.length - content.trimStart().length);
      const statement = content.trim();
      statements.push({ text: statement, sanitized: statement, start: from, end: from + statement.length, terminatorEnd: from + statement.length });
    }
    start += line.length + 1;
  }
  return statements;
}
