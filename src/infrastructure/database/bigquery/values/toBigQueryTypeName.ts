import type { BigQueryField } from '../model/BigQueryField';

// The API still names some types by their legacy names; results and the schema show the GoogleSQL ones.
const GOOGLE_SQL_NAMES: Readonly<Record<string, string>> = { INTEGER: 'INT64', FLOAT: 'FLOAT64', BOOLEAN: 'BOOL', RECORD: 'STRUCT' };

export function toBigQueryTypeName(field: BigQueryField): string {
  const name = GOOGLE_SQL_NAMES[field.type] ?? field.type;
  return field.mode === 'REPEATED' ? `ARRAY<${name}>` : name;
}
