import { types } from 'cassandra-driver';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { CassandraType } from '../model/CassandraType';

const { dataTypes } = types;
type Parse = (text: string) => unknown;

function toNumber(text: string): number {
  const value = Number(text);
  if (text.trim() === '' || Number.isNaN(value)) {
    throw new Error(l10n.t('"{0}" is not a number.', text));
  }
  return value;
}

const PARSERS = new Map<number, Parse>([
  [dataTypes.int, toNumber],
  [dataTypes.smallint, toNumber],
  [dataTypes.tinyint, toNumber],
  [dataTypes.float, toNumber],
  [dataTypes.double, toNumber],
  [dataTypes.bigint, (text) => types.Long.fromString(text)],
  [dataTypes.counter, (text) => types.Long.fromString(text)],
  [dataTypes.varint, (text) => types.Integer.fromString(text)],
  [dataTypes.decimal, (text) => types.BigDecimal.fromString(text)],
  [dataTypes.boolean, (text) => ['true', '1', 't', 'yes'].includes(text.trim().toLowerCase())],
  [dataTypes.uuid, (text) => types.Uuid.fromString(text)],
  [dataTypes.timeuuid, (text) => types.TimeUuid.fromString(text)],
  [dataTypes.timestamp, (text) => new Date(text.includes('T') ? text : text.replace(' ', 'T'))],
  [dataTypes.date, (text) => types.LocalDate.fromString(text)],
  [dataTypes.time, (text) => types.LocalTime.fromString(text)],
  [dataTypes.inet, (text) => types.InetAddress.fromString(text)],
  [dataTypes.duration, (text) => types.Duration.fromString(text)],
  [dataTypes.blob, (text) => Buffer.from(text.replace(/^0x/i, ''), 'hex')],
]);
const JSON_TYPES = new Set<number>([dataTypes.list, dataTypes.set, dataTypes.map, dataTypes.tuple, dataTypes.udt]);

// Values from the table screen are text; a prepared CQL statement wants each one in the type of its column.
export function toCassandraValue(text: string | null, type: CassandraType | undefined): unknown {
  if (text === null || !type) {
    return text;
  }
  const parse = PARSERS.get(type.code);
  if (parse) {
    return parse(text);
  }
  return JSON_TYPES.has(type.code) ? JSON.parse(text) : text;
}
