import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../../drivers/sql/getSqlDialect';
import type { LexicalRules } from '../../../../domain/dialect/model/LexicalRules';
import type { SqlStatement } from '../../model/SqlStatement';

const STRING_PLACEHOLDER = " '?' ";

const IDENTIFIER_PLACEHOLDER = ' _identifier_ ';

const DOLLAR_QUOTE_TAG = /^\$(?:[A-Za-z_]\w*)?\$/;

const WORD_CHARACTER = /\w/;

const CONDITIONAL_COMMENT_OPENING = /^\/\*M?!\d*/;

const LINE_BREAK = '\n';

// The body of a trigger is a block of statements, each ending in a semicolon, between BEGIN and END.
const TRIGGER_OPENING = /^\s*create\b[^(;]*?\btrigger\b/i;

const BLOCK_OPENING = /\b(?:begin|case)\b/gi;

// END IF, END FOR, END WHILE, END LOOP and END REPEAT close statements that BEGIN does not open.
const BLOCK_CLOSING = /\bend\b(?!\s+(?:if|for|while|loop|repeat)\b)/gi;

export function scanStatements(sql: string, kind?: DriverId): SqlStatement[] {
  return new SqlScanner(sql, kind ? getSqlDialect(kind) : undefined).scan();
}

class SqlScanner {
  private position = 0;
  private sanitized = '';
  private start?: number;
  private end = 0;
  private isInsideConditionalComment = false;
  private readonly statements: SqlStatement[] = [];
  private readonly batchSeparator?: RegExp;

  constructor(
    private readonly sql: string,
    private readonly dialect?: LexicalRules,
  ) {
    const separator = dialect?.batchSeparator;
    // The separator stands alone on its line, optionally with a repeat count, as in "GO 5".
    this.batchSeparator = separator ? new RegExp(String.raw`[ \t]*${separator}(?:[ \t]+\d+)?[ \t]*(?=\r?\n|$)`, 'iy') : undefined;
  }

  scan(): SqlStatement[] {
    while (this.position < this.sql.length) {
      this.consumeNext();
    }
    this.finishStatement(this.sql.length);
    return this.statements;
  }

  private consumeNext(): void {
    const char = this.sql[this.position];
    const next = this.sql[this.position + 1];
    const dollarTag = this.readDollarTag(char);

    if (this.isInsideConditionalComment && char === '*' && next === '/') {
      this.closeConditionalComment();
    } else if ((char === '-' && next === '-') || this.startsLineComment(char, next)) {
      this.skipComment('\n');
    } else if (char === '/' && next === '*') {
      this.consumeBlockComment();
    } else if (char === "'") {
      this.skipQuoted(char, STRING_PLACEHOLDER);
    } else if (char === '"' || char === '`') {
      this.skipQuoted(char, IDENTIFIER_PLACEHOLDER);
    } else if (char === '[' && this.dialect?.hasBracketIdentifiers) {
      this.skipQuoted(']', IDENTIFIER_PLACEHOLDER);
    } else if (this.readBatchSeparator()) {
      this.consumeBatchSeparator();
    } else if (dollarTag) {
      this.skipDollarQuoted(dollarTag);
    } else if (char === ';' && (this.isInsideBody() || this.dialect?.blockStatementOpening?.test(this.sanitized))) {
      this.consumePlainCharacter(char);
    } else if (char === ';') {
      this.position++;
      this.finishStatement(this.position);
    } else {
      this.consumePlainCharacter(char);
    }
  }

  private readBatchSeparator(): RegExpExecArray | null {
    const isLineStart = this.position === 0 || this.sql[this.position - 1] === LINE_BREAK;
    if (!this.batchSeparator || !isLineStart) {
      return null;
    }
    this.batchSeparator.lastIndex = this.position;
    return this.batchSeparator.exec(this.sql);
  }

  private consumeBatchSeparator(): void {
    const from = this.position;
    this.position += this.readBatchSeparator()?.[0].length ?? 0;
    this.finishStatement(from);
  }

  private consumeBlockComment(): void {
    const opening = this.dialect?.hasConditionalComments === false ? null : CONDITIONAL_COMMENT_OPENING.exec(this.sql.slice(this.position));
    if (!opening) {
      this.skipComment('*/', 2);
      return;
    }
    const from = this.position;
    this.position += opening[0].length;
    this.isInsideConditionalComment = true;
    this.sanitized += ' ';
    this.markSignificant(from);
  }

  private closeConditionalComment(): void {
    const from = this.position;
    this.position += 2;
    this.isInsideConditionalComment = false;
    this.sanitized += ' ';
    this.markSignificant(from);
  }

  private startsLineComment(char: string, next: string | undefined): boolean {
    return (char === '#' && (this.dialect?.hasHashComments ?? true)) || (char === '/' && next === '/' && this.dialect?.hasDoubleSlashComments === true);
  }

  private readDollarTag(char: string): string | undefined {
    if (char !== '$' || this.dialect?.hasDollarQuotes === false) {
      return undefined;
    }
    return DOLLAR_QUOTE_TAG.exec(this.sql.slice(this.position))?.[0];
  }

  private consumePlainCharacter(char: string): void {
    const from = this.position;
    this.sanitized += char;
    this.position++;
    if (char.trim().length > 0) {
      this.markSignificant(from);
    }
  }

  private skipComment(terminator: string, openingLength = 1): void {
    const end = this.sql.indexOf(terminator, this.position + openingLength);
    this.position = end === -1 ? this.sql.length : end + terminator.length;
    this.sanitized += ' ';
  }

  private skipDollarQuoted(tag: string): void {
    const from = this.position;
    const end = this.sql.indexOf(tag, this.position + tag.length);
    this.position = end === -1 ? this.sql.length : end + tag.length;
    this.sanitized += STRING_PLACEHOLDER;
    this.markSignificant(from);
  }

  private skipQuoted(quote: string, replacement: string): void {
    const from = this.position;
    const allowsBackslashEscape = this.allowsBackslashEscape(quote);
    this.position++;
    while (this.position < this.sql.length) {
      const char = this.sql[this.position];
      if (char === '\\' && allowsBackslashEscape) {
        this.position += 2;
      } else if (char === quote && this.sql[this.position + 1] === quote) {
        this.position += 2;
      } else if (char === quote) {
        this.position++;
        break;
      } else {
        this.position++;
      }
    }
    this.sanitized += replacement;
    this.markSignificant(from);
  }

  private allowsBackslashEscape(quote: string): boolean {
    if (this.dialect?.backslashEscapes === 'all-strings') {
      return quote !== '`';
    }
    if (quote !== "'" || this.dialect?.backslashEscapes === 'none') {
      return false;
    }
    return this.dialect?.backslashEscapes === 'escape-strings-only' ? this.isEscapeStringPrefix() : true;
  }

  private isEscapeStringPrefix(): boolean {
    const previous = this.sql[this.position - 1];
    const beforePrevious = this.sql[this.position - 2] ?? '';
    return (previous === 'E' || previous === 'e') && !WORD_CHARACTER.test(beforePrevious);
  }

  // CASE also closes with END, so it counts as a block to keep the END of a CASE from closing the body.
  private isInsideBody(): boolean {
    if (!(this.dialect?.bodyStatementOpening ?? TRIGGER_OPENING).test(this.sanitized)) {
      return false;
    }
    const openings = this.sanitized.match(BLOCK_OPENING)?.length ?? 0;
    return openings > (this.sanitized.match(BLOCK_CLOSING)?.length ?? 0);
  }

  private markSignificant(from: number): void {
    this.start ??= from;
    this.end = this.position;
  }

  private finishStatement(terminatorEnd: number): void {
    const sanitized = this.sanitized.trim();
    if (sanitized.length > 0 && this.start !== undefined) {
      this.statements.push({
        text: this.sql.slice(this.start, this.end),
        sanitized,
        start: this.start,
        end: this.end,
        terminatorEnd,
      });
    }
    this.sanitized = '';
    this.start = undefined;
  }
}
