const PAIR_SEPARATOR = ';';
const QUOTES: Readonly<Record<string, string>> = { '{': '}', '"': '"', "'": "'" };

// Splits "Key=Value;Key2={Value;with;semicolons}" into lower-case keys, honoring the quotes ADO accepts around values.
export function readSqlServerPairs(text: string): Map<string, string> {
  const pairs = new Map<string, string>();
  let rest = text.trim();
  while (rest.length > 0) {
    const equals = rest.indexOf('=');
    if (equals === -1) {
      break;
    }
    const key = rest.slice(0, equals).trim().toLowerCase();
    const afterEquals = rest.slice(equals + 1).trimStart();
    const closing = QUOTES[afterEquals[0]];
    const end = closing ? afterEquals.indexOf(closing, 1) : afterEquals.indexOf(PAIR_SEPARATOR);
    const value = closing ? afterEquals.slice(1, end === -1 ? undefined : end) : afterEquals.slice(0, end === -1 ? undefined : end);
    const consumed = closing ? end + 1 : end;
    pairs.set(key, value.trim());
    rest = consumed <= 0 || consumed >= afterEquals.length ? '' : afterEquals.slice(consumed).replace(/^\s*;/, '');
  }
  return pairs;
}
