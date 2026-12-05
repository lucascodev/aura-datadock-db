import type { SqlStatement } from '../../model/SqlStatement';
import { WHITESPACE } from '../constants/whitespace';

const OPENERS = new Set(['(', '[', '{']);
const CLOSERS = new Set([')', ']', '}']);
const QUOTES = new Set(['"', "'"]);
const CHAINED_CALL = '.';

// Splits mongosh text into statements: at a semicolon, or at a line break outside brackets unless the next line
// goes on with a chained call such as .sort(). Strings and comments never split.
export function scanMongoshStatements(text: string): SqlStatement[] {
  return new MongoshSplitter(text).split();
}

class MongoshSplitter {
  private position = 0;
  private depth = 0;
  private start?: number;
  private end = 0;
  private readonly statements: SqlStatement[] = [];

  constructor(private readonly text: string) {}

  split(): SqlStatement[] {
    while (this.position < this.text.length) {
      this.consume();
    }
    this.finish(this.text.length);
    return this.statements;
  }

  private consume(): void {
    const char = this.text[this.position];
    const next = this.text[this.position + 1];
    if (char === '/' && (next === '/' || next === '*')) {
      this.skipComment(next === '/' ? '\n' : '*/');
    } else if (QUOTES.has(char)) {
      this.skipString(char);
    } else if (this.depth === 0 && (char === ';' || (char === '\n' && !this.continuesOnNextLine()))) {
      this.position++;
      this.finish(this.position);
    } else {
      this.depth += OPENERS.has(char) ? 1 : CLOSERS.has(char) ? -1 : 0;
      this.mark(char);
      this.position++;
    }
  }

  private continuesOnNextLine(): boolean {
    let index = this.position + 1;
    while (index < this.text.length && WHITESPACE.test(this.text[index])) {
      index++;
    }
    return this.text[index] === CHAINED_CALL;
  }

  private skipComment(terminator: string): void {
    const end = this.text.indexOf(terminator, this.position + 2);
    this.position = end === -1 ? this.text.length : end + (terminator === '\n' ? 0 : terminator.length);
  }

  private skipString(quote: string): void {
    const from = this.position;
    this.position++;
    while (this.position < this.text.length && this.text[this.position] !== quote) {
      this.position += this.text[this.position] === '\\' ? 2 : 1;
    }
    this.position++;
    this.start ??= from;
    this.end = Math.min(this.position, this.text.length);
  }

  private mark(char: string): void {
    if (!WHITESPACE.test(char)) {
      this.start ??= this.position;
      this.end = this.position + 1;
    }
  }

  private finish(terminatorEnd: number): void {
    if (this.start !== undefined) {
      const statement = this.text.slice(this.start, this.end);
      this.statements.push({ text: statement, sanitized: statement, start: this.start, end: this.end, terminatorEnd });
    }
    this.start = undefined;
    this.depth = 0;
  }
}
