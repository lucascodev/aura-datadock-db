const NUMERIC_LITERAL = /^-?\d+(\.\d+)?$/;
const FUNCTION_CALL = /^[A-Za-z_]\w*\(.*\)$/;
const QUOTED_LITERAL = /^'.*'$/s;
// MySQL 5.7 and TiDB report these without the DEFAULT_GENERATED marker.
const DATE_TIME_KEYWORD = /^(CURRENT_TIMESTAMP|CURRENT_DATE|CURRENT_TIME|LOCALTIMESTAMP|LOCALTIME)(\(\d*\))?$/i;
const GENERATED_DEFAULT_MARKER = 'DEFAULT_GENERATED';
const MARIADB_NULL_LITERAL = 'NULL';

export function normalizeMysqlDefault(value: string | null, extra: string): string | undefined {
  if (value === null || value === MARIADB_NULL_LITERAL) {
    return undefined;
  }
  if (extra.includes(GENERATED_DEFAULT_MARKER) || NUMERIC_LITERAL.test(value) || FUNCTION_CALL.test(value) || QUOTED_LITERAL.test(value) || DATE_TIME_KEYWORD.test(value)) {
    return value;
  }
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}
