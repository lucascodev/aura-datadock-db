import type { DuckDbModule, DuckDbValueConverter } from '../model/DuckDbModule';

// Starts from the JSON converter of the library, which gives dates, decimals and 64-bit integers as text. Bytes stay
// bytes, for the grid and the export to show them as hex, and an integer a number holds exactly becomes a number.
export function createDuckDbConverter(duckdb: DuckDbModule): DuckDbValueConverter {
  const { DuckDBTypeId, JsonDuckDBValueConverter } = duckdb;
  const wideIntegers = new Set([DuckDBTypeId.BIGINT, DuckDBTypeId.UBIGINT, DuckDBTypeId.HUGEINT, DuckDBTypeId.UHUGEINT]);
  const convert: DuckDbValueConverter = (value, type, converter) => {
    if (value === null) {
      return null;
    }
    if (type.typeId === DuckDBTypeId.BLOB) {
      return Buffer.from((value as { readonly bytes: Uint8Array }).bytes);
    }
    const json = JsonDuckDBValueConverter(value, type, converter as never);
    if (wideIntegers.has(type.typeId) && typeof json === 'string' && Number.isSafeInteger(Number(json))) {
      return Number(json);
    }
    return json;
  };
  return convert;
}
