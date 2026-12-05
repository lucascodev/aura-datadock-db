import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';

const INSERT = /^\s*INSERT\b/i;

// CQL writes are upserts that report no row count. A lightweight transaction does: IF EXISTS on an UPDATE or DELETE
// and IF NOT EXISTS on an INSERT answer whether the row was there, so a save never edits a row someone removed nor
// overwrites one someone added.
export function withRowCheck(statement: ParameterizedStatement): string {
  if (statement.expectedRows === undefined) {
    return statement.sql;
  }
  return `${statement.sql.trim().replace(/;$/, '')} ${INSERT.test(statement.sql) ? 'IF NOT EXISTS' : 'IF EXISTS'}`;
}
