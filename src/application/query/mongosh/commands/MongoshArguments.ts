import type { JsonValue } from '../../../../domain/database/model/JsonValue';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { MongoshCall } from '../model/MongoshCall';

type JsonObject = { readonly [key: string]: JsonValue };

function isDocument(value: JsonValue | undefined): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Reads the arguments of a call by position, failing with the method name when one has the wrong shape.
export class MongoshArguments {
  constructor(private readonly call: MongoshCall) {}

  document(index: number, fallback?: JsonObject): JsonObject {
    const value = this.call.args[index];
    if (value === undefined && fallback) {
      return fallback;
    }
    if (!isDocument(value)) {
      throw this.fail(l10n.t('a document'), index);
    }
    return value;
  }

  documents(index: number): readonly JsonObject[] {
    const value = this.call.args[index];
    if (!Array.isArray(value) || !value.every(isDocument)) {
      throw this.fail(l10n.t('a list of documents'), index);
    }
    return value;
  }

  documentOrPipeline(index: number): JsonObject | readonly JsonObject[] {
    return Array.isArray(this.call.args[index]) ? this.documents(index) : this.document(index);
  }

  text(index: number): string {
    const value = this.call.args[index];
    if (typeof value !== 'string') {
      throw this.fail(l10n.t('a text'), index);
    }
    return value;
  }

  count(index: number): number {
    const value = this.call.args[index];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw this.fail(l10n.t('a whole number'), index);
    }
    return value;
  }

  private fail(expected: string, index: number): Error {
    return new Error(l10n.t('{0}() expects {1} as argument {2}.', this.call.method, expected, index + 1));
  }
}
