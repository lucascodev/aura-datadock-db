import type { OracleExecuteOptions, OracleModule } from '../model/OracleModule';

type FetchTypeHandler = NonNullable<OracleExecuteOptions['fetchTypeHandler']>;

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

// A NUMBER read as a JavaScript number loses digits past 15, so it comes as text and only an integer a number holds
// exactly becomes a number, as decimals do in the other drivers.
function toExactNumber(value: unknown): unknown {
  return typeof value === 'string' && /^-?\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : value;
}

// The thin driver reads a DATE or TIMESTAMP, which carry no time zone, as a Date in the local zone; its local
// fields are the value stored, written back as Oracle shows it.
function toLocalText(withFraction: boolean): (value: unknown) => unknown {
  return (value) => {
    if (!(value instanceof Date)) {
      return value;
    }
    const text = `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
    return withFraction ? `${text}.${pad(value.getMilliseconds(), 3)}` : text;
  };
}

// A timestamp with a time zone is an instant, shown in UTC.
function toInstantText(value: unknown): unknown {
  return value instanceof Date ? value.toISOString() : value;
}

export function createOracleFetchHandler(oracledb: OracleModule): FetchTypeHandler {
  const converters = new Map<unknown, (value: unknown) => unknown>([
    [oracledb.DB_TYPE_DATE, toLocalText(false)],
    [oracledb.DB_TYPE_TIMESTAMP, toLocalText(true)],
    [oracledb.DB_TYPE_TIMESTAMP_TZ, toInstantText],
    [oracledb.DB_TYPE_TIMESTAMP_LTZ, toInstantText],
  ]);
  return (metadata) => {
    if (metadata.dbType === oracledb.DB_TYPE_NUMBER) {
      return { type: oracledb.STRING, converter: toExactNumber };
    }
    if (metadata.dbType === oracledb.DB_TYPE_CLOB || metadata.dbType === oracledb.DB_TYPE_NCLOB) {
      return { type: oracledb.STRING };
    }
    if (metadata.dbType === oracledb.DB_TYPE_BLOB) {
      return { type: oracledb.BUFFER };
    }
    const converter = converters.get(metadata.dbType);
    return converter ? { converter } : undefined;
  };
}
