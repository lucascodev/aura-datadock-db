const QUOTE = '"';

// sp_rename takes the new name as plain text: quotes in it would become part of the name.
export function unquoteSqlServerName(quoted: string): string {
  if (!quoted.startsWith(QUOTE) || !quoted.endsWith(QUOTE)) {
    return quoted;
  }
  return quoted.slice(1, -1).split(QUOTE + QUOTE).join(QUOTE);
}
