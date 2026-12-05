import type { BigQueryQueryReply } from '../model/BigQueryQueryReply';
import { toBigQueryTypeName } from './toBigQueryTypeName';
import { toBigQueryValue } from './toBigQueryValue';

// The columns, their GoogleSQL types and the rows of one page of a result.
export function toResultRows(reply: BigQueryQueryReply): { columns: string[]; columnTypes: string[]; rows: unknown[][] } {
  const fields = reply.schema?.fields ?? [];
  return {
    columns: fields.map((field) => field.name),
    columnTypes: fields.map(toBigQueryTypeName),
    rows: (reply.rows ?? []).map((row) => fields.map((field, index) => toBigQueryValue(field, row.f[index]?.v))),
  };
}
