import type { SnowflakeReply } from '../model/SnowflakeReply';
import { toSnowflakeTypeName } from './toSnowflakeTypeName';
import { toSnowflakeValue } from './toSnowflakeValue';

// The columns, their types and the rows of one partition of a result.
export function toResultRows(reply: SnowflakeReply): { columns: string[]; columnTypes: string[]; rows: unknown[][] } {
  const rowType = reply.resultSetMetaData?.rowType ?? [];
  return {
    columns: rowType.map((column) => column.name),
    columnTypes: rowType.map(toSnowflakeTypeName),
    rows: (reply.data ?? []).map((row) => rowType.map((column, index) => toSnowflakeValue(column, row[index] ?? null))),
  };
}
