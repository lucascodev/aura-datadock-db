import type { DatabaseSync, StatementSync } from 'node:sqlite';
import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';
import type { SqliteQueryOutcome } from '../model/SqliteOutcomes';
import { toSqliteCell } from './toSqliteCell';

// Without StatementSync.columns (Node before 22.16), only the first word tells a read from a write.
const READING_STATEMENT = /^\s*(select|with|pragma|explain|values)\b/i;

// What may follow the last statement: blanks, semicolons and comments.
const NOTHING_LEFT = /^(?:[\s;]+|--[^\n]*|\/\*[\s\S]*?\*\/)*$/;

interface ColumnMetadata {
  readonly name: string;
  readonly type: string | null;
}

type ReadableStatement = StatementSync & { columns?: () => ColumnMetadata[]; setReturnArrays?: (enabled: boolean) => void };

function readRows(statement: ReadableStatement, params: readonly CellValue[], maxRows: number): SqliteQueryOutcome {
  const columns = statement.columns?.();
  const columnTypes = columns?.map((column) => column.type ?? undefined) ?? [];
  statement.setReturnArrays?.(true);
  const rows: unknown[][] = [];
  let names = columns?.map((column) => column.name);
  for (const row of statement.iterate(...params)) {
    if (rows.length === maxRows) {
      return { columns: names ?? [], columnTypes, rows, truncated: true };
    }
    names ??= Object.keys(row);
    rows.push((Array.isArray(row) ? row : Object.values(row)).map(toSqliteCell));
  }
  return { columns: names ?? [], columnTypes, rows, truncated: false };
}

function runOne(statement: ReadableStatement, sql: string, params: readonly CellValue[], maxRows: number): SqliteQueryOutcome {
  statement.setReadBigInts(true);
  const isWrite = statement.columns ? statement.columns().length === 0 : !READING_STATEMENT.test(sql);
  if (!isWrite) {
    return readRows(statement, params, maxRows);
  }
  const { changes } = statement.run(...params);
  return { columns: [], columnTypes: [], rows: [], truncated: false, changes: Number(changes) };
}

// SQLite prepares only the first statement of a text, so the rest is prepared in turn instead of being dropped;
// as with the other drivers, the last statement gives the result.
export function executeSqliteQuery(database: DatabaseSync, sql: string, params: readonly CellValue[], maxRows: number): SqliteQueryOutcome {
  let remaining = sql;
  let outcome: SqliteQueryOutcome = { columns: [], columnTypes: [], rows: [], truncated: false, changes: 0 };
  while (!NOTHING_LEFT.test(remaining)) {
    const statement = database.prepare(remaining) as ReadableStatement;
    outcome = runOne(statement, statement.sourceSQL, params, maxRows);
    remaining = remaining.slice(remaining.indexOf(statement.sourceSQL) + statement.sourceSQL.length);
  }
  return outcome;
}
