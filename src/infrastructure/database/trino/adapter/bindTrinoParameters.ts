import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { toSqlLiteral } from '../../../../application/sql/building/toSqlLiteral';

// The statement protocol takes plain text, so values are bound by EXECUTE IMMEDIATE, which keeps them apart from
// the statement as the ? placeholders of a prepared statement would.
export function bindTrinoParameters(kind: DriverId, sql: string, params: readonly CellValue[]): string {
  if (params.length === 0) {
    return sql;
  }
  const values = params.map((value) => toSqlLiteral(kind, value)).join(', ');
  return `EXECUTE IMMEDIATE ${toSqlLiteral(kind, sql)} USING ${values}`;
}
