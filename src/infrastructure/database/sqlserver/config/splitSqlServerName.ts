const SEPARATOR = '\\';

interface QualifiedName {
  readonly prefix?: string;
  readonly name: string;
}

// SQL Server writes both "host\INSTANCE" and "DOMAIN\user" with a backslash.
export function splitSqlServerName(value: string): QualifiedName {
  const index = value.indexOf(SEPARATOR);
  return index === -1 ? { name: value } : { prefix: value.slice(0, index), name: value.slice(index + 1) };
}
