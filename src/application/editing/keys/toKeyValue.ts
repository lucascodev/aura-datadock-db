import type { KeyValue } from '../../../domain/database/keys/model/KeyValue';
import { JSON_KEY_ALIAS, JSON_KEY_TYPE } from '../../../domain/database/keys/constants/jsonKeyType';
import { l10n } from '../../../domain/i18n/translation/l10n';


function parse(text: string, shape: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(l10n.t('The value of a {0} is JSON, such as {1}.', shape, shape === 'hash' || shape === 'zset' ? '{"a": "1"}' : '["a", "b"]'));
  }
}

function toObject(text: string, shape: string): Record<string, unknown> {
  const value = parse(text, shape);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(l10n.t('The value of a {0} is a JSON object, such as {1}.', shape, '{"a": "1"}'));
  }
  return value as Record<string, unknown>;
}

function toList(text: string, shape: string): string[] {
  const value = parse(text, shape);
  if (!Array.isArray(value)) {
    throw new Error(l10n.t('The value of a {0} is a JSON array, such as {1}.', shape, '["a", "b"]'));
  }
  return value.map((item) => (typeof item === 'string' ? item : JSON.stringify(item)));
}

// Redis removes a key whose structure has no element left, so an empty one is refused instead of deleting the key.
function requireElements<T extends KeyValue>(value: T, count: number): T {
  if (count === 0) {
    throw new Error(l10n.t('A {0} needs at least one element; delete the key instead.', value.type));
  }
  return value;
}

// The grid holds every value as text: a hash and a sorted set as a JSON object, a list and a set as a JSON array,
// a RedisJSON document as its JSON. Streams change by entries, with XADD and XDEL in the editor.
export function toKeyValue(type: string, text: string): KeyValue {
  switch (type === JSON_KEY_ALIAS ? JSON_KEY_TYPE : type) {
    case 'string':
      return { type: 'string', text };
    case 'hash': {
      const fields = Object.entries(toObject(text, type)).map(([field, value]) => [field, typeof value === 'string' ? value : JSON.stringify(value)]);
      return requireElements({ type: 'hash', fields: Object.fromEntries(fields) }, fields.length);
    }
    case 'list': {
      const items = toList(text, type);
      return requireElements({ type: 'list', items }, items.length);
    }
    case 'set': {
      const members = [...new Set(toList(text, type))];
      return requireElements({ type: 'set', members }, members.length);
    }
    case 'zset': {
      const scores = Object.entries(toObject(text, type)).map(([member, score]) => [member, Number(score)] as const);
      if (scores.some(([, score]) => Number.isNaN(score))) {
        throw new Error(l10n.t('Each member of a sorted set has a number as its score.'));
      }
      return requireElements({ type: 'zset', scores: Object.fromEntries(scores) }, scores.length);
    }
    case JSON_KEY_TYPE:
      parse(text, JSON_KEY_ALIAS);
      return { type: JSON_KEY_TYPE, json: text };
    default:
      throw new Error(l10n.t('A key of type {0} cannot be written here; use the editor.', type));
  }
}
