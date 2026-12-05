import { l10n } from '../../../../domain/i18n/translation/l10n';
import { WHITESPACE } from '../constants/whitespace';
import type { MongoshToken } from '../model/MongoshToken';

const PUNCTUATION = new Set(['(', ')', '[', ']', '{', '}', ',', ':', '.', ';']);
const IDENTIFIER_START = /[A-Za-z_$]/;
const IDENTIFIER_PART = /[\w$]/;
const NUMBER = /^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/;
const DIGIT = /\d/;
const SIGNS = new Set(['-', '.']);
const REGEX_FLAGS = /^[dgimsuy]*/;
// A slash starts a regular expression where a value is expected; the language has no division to confuse it with.
const VALUE_STARTERS = new Set(['(', ',', '[', ':', '{']);
const ESCAPES: Readonly<Record<string, string>> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '0': '\0' };
const HEX_LENGTHS: Readonly<Record<string, number>> = { u: 4, x: 2 };

// Splits the subset of mongosh the extension reads into tokens. Nothing here is ever evaluated as JavaScript.
export class MongoshLexer {
  private position = 0;
  private readonly tokens: MongoshToken[] = [];

  constructor(private readonly text: string) {}

  tokenize(): MongoshToken[] {
    while (this.skipSpaceAndComments()) {
      this.tokens.push(this.readToken());
    }
    return this.tokens;
  }

  private skipSpaceAndComments(): boolean {
    while (this.position < this.text.length) {
      const char = this.text[this.position];
      const next = this.text[this.position + 1];
      if (WHITESPACE.test(char)) {
        this.position++;
      } else if (char === '/' && next === '/') {
        const end = this.text.indexOf('\n', this.position);
        this.position = end === -1 ? this.text.length : end;
      } else if (char === '/' && next === '*') {
        const end = this.text.indexOf('*/', this.position + 2);
        this.position = end === -1 ? this.text.length : end + 2;
      } else {
        return true;
      }
    }
    return false;
  }

  private readToken(): MongoshToken {
    const char = this.text[this.position];
    const start = this.position;
    if (char === '"' || char === "'") {
      return { kind: 'string', value: this.readString(char), position: start };
    }
    if (char === '/' && this.expectsValue()) {
      return this.readRegex();
    }
    const startsNumber = DIGIT.test(char) || (SIGNS.has(char) && this.expectsValue());
    const number = startsNumber ? NUMBER.exec(this.text.slice(this.position)) : null;
    if (number) {
      this.position += number[0].length;
      return { kind: 'number', value: number[0], position: start };
    }
    if (PUNCTUATION.has(char)) {
      this.position++;
      return { kind: 'punctuation', value: char, position: start };
    }
    if (IDENTIFIER_START.test(char)) {
      return { kind: 'identifier', value: this.readIdentifier(), position: start };
    }
    throw new Error(l10n.t('Unexpected "{0}" at position {1}.', char, start + 1));
  }

  private expectsValue(): boolean {
    const previous = this.tokens.at(-1);
    return previous === undefined || (previous.kind === 'punctuation' && VALUE_STARTERS.has(previous.value));
  }

  private readIdentifier(): string {
    const start = this.position;
    while (this.position < this.text.length && IDENTIFIER_PART.test(this.text[this.position])) {
      this.position++;
    }
    return this.text.slice(start, this.position);
  }

  private readString(quote: string): string {
    const start = this.position;
    let value = '';
    this.position++;
    while (this.position < this.text.length && this.text[this.position] !== quote) {
      value += this.text[this.position] === '\\' ? this.readEscape() : this.text[this.position++];
    }
    if (this.position >= this.text.length) {
      throw new Error(l10n.t('The text that starts at position {0} is not closed.', start + 1));
    }
    this.position++;
    return value;
  }

  private readEscape(): string {
    const code = this.text[this.position + 1] ?? '';
    const hexLength = HEX_LENGTHS[code];
    if (hexLength !== undefined) {
      const hex = this.text.slice(this.position + 2, this.position + 2 + hexLength);
      this.position += 2 + hexLength;
      return String.fromCharCode(parseInt(hex, 16));
    }
    this.position += 2;
    return ESCAPES[code] ?? code;
  }

  private readRegex(): MongoshToken {
    const start = this.position;
    let isInClass = false;
    this.position++;
    while (this.position < this.text.length && (this.text[this.position] !== '/' || isInClass)) {
      const char = this.text[this.position];
      if (char === '[' || char === ']') {
        isInClass = char === '[';
      }
      this.position += char === '\\' ? 2 : 1;
    }
    if (this.position >= this.text.length) {
      throw new Error(l10n.t('The regular expression that starts at position {0} is not closed.', start + 1));
    }
    const pattern = this.text.slice(start + 1, this.position);
    this.position++;
    const flags = REGEX_FLAGS.exec(this.text.slice(this.position))?.[0] ?? '';
    this.position += flags.length;
    return { kind: 'regex', value: pattern, flags, position: start };
  }
}
