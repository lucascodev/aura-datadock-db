import type { SqlServerColumnValue } from '../model/SqlServerColumn';
import { MS_PER_SECOND } from '../../constants/msPerSecond';

const DATE_TYPES = new Set(['Date']);
const TIME_TYPES = new Set(['Time']);
const DATE_TIME_TYPES = new Set(['DateTime', 'DateTimeN', 'SmallDateTime', 'DateTime2']);
const OFFSET_TYPE = 'DateTimeOffset';
// tedious hands DATETIMEOFFSET over already converted to UTC, without the original offset.
const UTC_OFFSET = '+00:00';
const DATETIME_SCALE = 3;
const SMALLDATETIME_SCALE = 0;

// tedious reads DATETIME2, TIME and DATETIMEOFFSET past the millisecond into this extra property.
type PreciseDate = Date & { readonly nanosecondsDelta?: number };

// Dates are returned as the text the database stores, like the other drivers, never shifted by a timezone.
export function readSqlServerValue({ value, metadata }: SqlServerColumnValue): unknown {
  if (!(value instanceof Date)) {
    return value;
  }
  const type = metadata.type.name;
  const date = value.toISOString().slice(0, 10);
  if (DATE_TYPES.has(type)) {
    return date;
  }
  const time = `${value.toISOString().slice(11, 19)}${formatFraction(value, scaleOf(type, metadata.scale))}`;
  if (TIME_TYPES.has(type)) {
    return time;
  }
  if (type === OFFSET_TYPE) {
    return `${date} ${time}${UTC_OFFSET}`;
  }
  return DATE_TIME_TYPES.has(type) ? `${date} ${time}` : value;
}

function scaleOf(type: string, scale: number | undefined): number {
  if (type === 'SmallDateTime') {
    return SMALLDATETIME_SCALE;
  }
  return scale ?? DATETIME_SCALE;
}

function formatFraction(value: PreciseDate, scale: number): string {
  if (scale === 0) {
    return '';
  }
  const seconds = value.getUTCMilliseconds() / MS_PER_SECOND + (value.nanosecondsDelta ?? 0);
  const units = Math.min(Math.round(seconds * 10 ** scale), 10 ** scale - 1);
  return `.${units.toString().padStart(scale, '0')}`;
}
