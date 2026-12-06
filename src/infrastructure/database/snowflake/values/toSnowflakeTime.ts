import { MS_PER_SECOND } from '../../constants/msPerSecond';

const SECONDS_PER_DAY = 86_400;
// TIMESTAMP_TZ carries its offset as minutes plus 1440, so the offset is never negative.
const OFFSET_BIAS_MINUTES = 1440;
const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;
const ISO_DATE_LENGTH = 10;

// The digits after the point, as many as Snowflake sent, without trailing zeros.
function toFraction(seconds: string): string {
  const digits = (seconds.split('.')[1] ?? '').replace(/0+$/, '');
  return digits ? `.${digits}` : '';
}

// The date and time of a count of seconds since the epoch, as YYYY-MM-DD HH:MM:SS with every digit of the fraction.
// A time before 1970 keeps milliseconds only, as its fraction counts backwards.
function toDateTime(seconds: string): string {
  const value = Number(seconds);
  if (value < 0) {
    return new Date(value * MS_PER_SECOND).toISOString().replace('T', ' ').replace('Z', '');
  }
  const whole = new Date(Math.trunc(value) * MS_PER_SECOND).toISOString().slice(0, -'.000Z'.length).replace('T', ' ');
  return `${whole}${toFraction(seconds)}`;
}

function toOffset(biasedMinutes: string): string {
  const minutes = Number(biasedMinutes) - OFFSET_BIAS_MINUTES;
  const sign = minutes < 0 ? '-' : '+';
  const hours = String(Math.trunc(Math.abs(minutes) / MINUTES_PER_HOUR)).padStart(2, '0');
  return `${sign}${hours}:${String(Math.abs(minutes) % MINUTES_PER_HOUR).padStart(2, '0')}`;
}

// Dates come as days since the epoch, times as seconds since midnight, and timestamps as seconds since the epoch,
// in UTC for LTZ, as the wall clock for NTZ, and with the offset after a space for TZ.
export function toSnowflakeTime(type: string, text: string): string {
  if (type === 'date') {
    return new Date(Number(text) * SECONDS_PER_DAY * MS_PER_SECOND).toISOString().slice(0, ISO_DATE_LENGTH);
  }
  if (type === 'time') {
    return toDateTime(text).slice(ISO_DATE_LENGTH + 1);
  }
  if (type === 'timestamp_tz') {
    const [seconds, offset] = text.split(' ');
    const minutes = Number(offset) - OFFSET_BIAS_MINUTES;
    return `${toDateTime(String(Number(seconds.split('.')[0]) + minutes * SECONDS_PER_MINUTE))}${toFraction(seconds)} ${toOffset(offset)}`;
  }
  return type === 'timestamp_ltz' ? `${toDateTime(text)} UTC` : toDateTime(text);
}
