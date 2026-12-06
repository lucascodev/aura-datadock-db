// Rows of a catalog query keyed by column name in lower case, since SHOW names its columns in lower case and
// INFORMATION_SCHEMA in upper case.
export function toRecords(columns: readonly string[], rows: readonly (readonly unknown[])[]): Record<string, unknown>[] {
  const keys = columns.map((column) => column.toLowerCase());
  return rows.map((row) => Object.fromEntries(keys.map((key, index) => [key, row[index]])));
}
