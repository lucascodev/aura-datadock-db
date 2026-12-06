const IDENTIFIER_QUOTE = '"';

// A name as Snowflake keeps it: one written without quotes is folded to upper case, and one in quotes is kept as
// written, with a doubled quote standing for one. The SQL API takes names exactly as they are kept.
export function toSnowflakeName(written: string): string {
  const name = written.trim();
  if (name.length >= 2 && name.startsWith(IDENTIFIER_QUOTE) && name.endsWith(IDENTIFIER_QUOTE)) {
    return name.slice(1, -1).split(IDENTIFIER_QUOTE + IDENTIFIER_QUOTE).join(IDENTIFIER_QUOTE);
  }
  return name.toUpperCase();
}
