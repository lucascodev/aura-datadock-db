import type { JsonValue } from '../../../../domain/database/model/JsonValue';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { MongoshCall, MongoshStatement } from '../model/MongoshCall';
import type { MongoshToken } from '../model/MongoshToken';
import { toConstructorValue } from './toConstructorValue';

const KEYWORDS: Readonly<Record<string, JsonValue>> = { true: true, false: false, null: null, undefined: null };
const GET_COLLECTION = 'getCollection';

// Reads db.<collection>.<method>(...).<chained>(...) and the literal values inside, by recursive descent.
export class MongoshParser {
  private index = 0;

  constructor(
    private readonly tokens: readonly MongoshToken[],
    private readonly textLength: number,
  ) {}

  parseStatement(): MongoshStatement {
    this.expectIdentifier('db');
    this.expect('.');
    const collection = this.readCollection();
    this.expect('.');
    const call = this.readCall();
    const chain: MongoshCall[] = [];
    while (this.accept('.')) {
      chain.push(this.readCall());
    }
    this.accept(';');
    if (this.peek()) {
      throw this.unexpected();
    }
    return { collection, call, chain };
  }

  private readCollection(): string {
    const name = this.expectIdentifier();
    if (name !== GET_COLLECTION || this.peek()?.value !== '(') {
      return name;
    }
    this.expect('(');
    const value = this.readValue();
    this.expect(')');
    if (typeof value !== 'string') {
      throw new Error(l10n.t('getCollection takes the name of the collection as text.'));
    }
    return value;
  }

  private readCall(): MongoshCall {
    const position = this.peek()?.position ?? this.textLength;
    const method = this.expectIdentifier();
    return { method, args: this.readArguments(), position };
  }

  private readArguments(): JsonValue[] {
    this.expect('(');
    const args: JsonValue[] = [];
    while (!this.accept(')')) {
      args.push(this.readValue());
      if (!this.accept(',')) {
        this.expect(')');
        break;
      }
    }
    return args;
  }

  private readValue(): JsonValue {
    const token = this.next();
    if (token.kind === 'string') {
      return token.value;
    }
    if (token.kind === 'number') {
      return Number(token.value);
    }
    if (token.kind === 'regex') {
      return { $regularExpression: { pattern: token.value, options: token.flags ?? '' } };
    }
    if (token.value === '{') {
      return this.readObject();
    }
    if (token.value === '[') {
      return this.readArray();
    }
    return this.readWord(token);
  }

  private readWord(token: MongoshToken): JsonValue {
    if (token.kind !== 'identifier') {
      throw this.unexpected(token);
    }
    // hasOwn, so inherited names such as toString or constructor are not taken for keywords.
    if (Object.hasOwn(KEYWORDS, token.value)) {
      return KEYWORDS[token.value];
    }
    const name = token.value === 'new' ? this.expectIdentifier() : token.value;
    if (this.peek()?.value !== '(') {
      throw new Error(l10n.t('"{0}" is not a value here. Variables and functions are not supported.', name));
    }
    return toConstructorValue(name, this.readArguments());
  }

  private readObject(): JsonValue {
    const entries: [string, JsonValue][] = [];
    while (!this.accept('}')) {
      const key = this.next();
      if (key.kind === 'punctuation' || key.kind === 'regex') {
        throw this.unexpected(key);
      }
      this.expect(':');
      entries.push([key.value, this.readValue()]);
      if (!this.accept(',')) {
        this.expect('}');
        break;
      }
    }
    return Object.fromEntries(entries);
  }

  private readArray(): JsonValue {
    const items: JsonValue[] = [];
    while (!this.accept(']')) {
      items.push(this.readValue());
      if (!this.accept(',')) {
        this.expect(']');
        break;
      }
    }
    return items;
  }

  private expectIdentifier(expected?: string): string {
    const token = this.next();
    if (token.kind !== 'identifier' || (expected !== undefined && token.value !== expected)) {
      throw this.unexpected(token);
    }
    return token.value;
  }

  private expect(punctuation: string): void {
    const token = this.next();
    if (token.kind !== 'punctuation' || token.value !== punctuation) {
      throw this.unexpected(token);
    }
  }

  private accept(punctuation: string): boolean {
    const token = this.peek();
    if (token?.kind === 'punctuation' && token.value === punctuation) {
      this.index++;
      return true;
    }
    return false;
  }

  private next(): MongoshToken {
    const token = this.peek();
    if (!token) {
      throw new Error(l10n.t('The statement ends too early.'));
    }
    this.index++;
    return token;
  }

  private peek(): MongoshToken | undefined {
    return this.tokens[this.index];
  }

  private unexpected(token = this.peek()): Error {
    return token
      ? new Error(l10n.t('Unexpected "{0}" at position {1}.', token.value, token.position + 1))
      : new Error(l10n.t('The statement ends too early.'));
  }
}
