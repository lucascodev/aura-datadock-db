// Models fence the query even when told not to, in the language of the query, as JSON or with no language at all.
export function extractSql(answer: string): string {
  const fenced = /```(?:sql|javascript|js|json|http|console|redis|bash|shell)?\s*([\s\S]*?)```/i.exec(answer);
  return (fenced ? fenced[1] : answer).trim();
}
