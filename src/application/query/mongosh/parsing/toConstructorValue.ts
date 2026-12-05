import type { JsonValue } from '../../../../domain/database/model/JsonValue';
import { l10n } from '../../../../domain/i18n/translation/l10n';

type Converter = (args: readonly JsonValue[]) => JsonValue;

const HEX_BYTE_DIGITS = 2;

function text(args: readonly JsonValue[], index = 0): string {
  const value = args[index];
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error(l10n.t('Expected a text or a number here.'));
  }
  return String(value);
}

function toDate(args: readonly JsonValue[]): JsonValue {
  const date = args.length === 0 ? new Date() : new Date(text(args));
  if (Number.isNaN(date.getTime())) {
    throw new Error(l10n.t('"{0}" is not a date.', text(args)));
  }
  return { $date: date.toISOString() };
}

// The mongosh constructors, written as the Extended JSON that the driver turns back into BSON values.
const CONVERTERS: Readonly<Record<string, Converter>> = {
  ObjectId: (args) => ({ $oid: text(args) }),
  ISODate: toDate,
  Date: toDate,
  NumberLong: (args) => ({ $numberLong: text(args) }),
  NumberInt: (args) => Number(text(args)),
  NumberDecimal: (args) => ({ $numberDecimal: text(args) }),
  Decimal128: (args) => ({ $numberDecimal: text(args) }),
  UUID: (args) => ({ $uuid: text(args) }),
  BinData: (args) => ({ $binary: { base64: text(args, 1), subType: Number(text(args)).toString(16).padStart(HEX_BYTE_DIGITS, '0') } }),
};

export function toConstructorValue(name: string, args: readonly JsonValue[]): JsonValue {
  const converter = Object.hasOwn(CONVERTERS, name) ? CONVERTERS[name] : undefined;
  if (!converter) {
    throw new Error(l10n.t('{0}() is not supported here. Use ObjectId, ISODate, NumberLong, NumberDecimal, UUID or BinData.', name));
  }
  return converter(args);
}
