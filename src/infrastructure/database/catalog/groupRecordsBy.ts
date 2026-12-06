// Rows of a catalog query grouped by the value of one column, keeping their order, as the columns of each table.
export function groupRecordsBy(rows: readonly Record<string, unknown>[], key: string): Map<string, Record<string, unknown>[]> {
  const groups = new Map<string, Record<string, unknown>[]>();
  rows.forEach((row) => groups.set(String(row[key]), [...(groups.get(String(row[key])) ?? []), row]));
  return groups;
}
