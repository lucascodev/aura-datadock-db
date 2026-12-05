import type { DatabaseSync } from 'node:sqlite';
import type { SqliteApplyOutcome } from '../model/SqliteOutcomes';
import type { SqliteStatementRequest } from '../model/SqliteWorkerRequest';

// A save runs in one transaction and stops at the first statement that changes an unexpected number of rows,
// so a row changed by someone else since it was read is never overwritten.
export function applySqliteStatements(database: DatabaseSync, statements: readonly SqliteStatementRequest[]): SqliteApplyOutcome {
  database.exec('BEGIN');
  try {
    let total = 0;
    for (const [index, statement] of statements.entries()) {
      const changes = Number(database.prepare(statement.sql).run(...statement.params).changes);
      if (statement.expectedRows !== undefined && changes !== statement.expectedRows) {
        database.exec('ROLLBACK');
        return { changes: total, mismatch: { index, changes } };
      }
      total += changes;
    }
    database.exec('COMMIT');
    return { changes: total };
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
