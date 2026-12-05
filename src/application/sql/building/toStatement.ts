import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getSqlDialect } from '../../../drivers/sql/getSqlDialect';
import type { CellValue, ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import { toSqlLiteral } from './toSqlLiteral';
import type { TemplatePart } from '../model/TemplatePart';

export function toStatement(kind: DriverId, parts: readonly TemplatePart[], expectedRows?: number): ParameterizedStatement {
  const { placeholder } = getSqlDialect(kind);
  const params: CellValue[] = [];

  const sql = parts
    .map((part) => {
      if (typeof part === 'string') {
        return part;
      }
      params.push(part.value);
      return placeholder(params.length);
    })
    .join('');
  const preview = parts.map((part) => (typeof part === 'string' ? part : toSqlLiteral(kind, part.value))).join('');

  return { sql, params, preview, expectedRows };
}
