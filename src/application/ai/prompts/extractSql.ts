// Models fence the query even when told not to, in sql, javascript or no language at all.
export function extractSql(answer: string): string {
  const fenced = /```(?:sql|javascript|js)?\s*([\s\S]*?)```/i.exec(answer);
  return (fenced ? fenced[1] : answer).trim();
}
