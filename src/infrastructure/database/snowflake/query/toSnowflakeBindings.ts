import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';
import type { SnowflakeBinding } from '../model/SnowflakeBinding';

// Values go as text, by the position of their ? counted from 1; Snowflake casts text to the type it is compared with.
export function toSnowflakeBindings(params: readonly CellValue[]): Readonly<Record<string, SnowflakeBinding>> | undefined {
  if (params.length === 0) {
    return undefined;
  }
  return Object.fromEntries(params.map((value, index) => [String(index + 1), { type: 'TEXT', value }]));
}
