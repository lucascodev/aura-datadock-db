import { formatValue } from '../../../../application/format/text/formatValue';
import type { StatementOutcome } from '../../../../application/query/model/StatementOutcome';
import { classifyQueryText } from '../../../../application/query/language/classifyQueryText';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { ResultColumnView, ResultSetView } from '../../../contracts/ResultsMessages';

// The kind classifies each statement on its own, so the header of a result says whether that statement read or wrote.
export function toResultSetView(outcome: StatementOutcome, kind?: DriverId): ResultSetView {
  if (outcome.status === 'failure') {
    const { status: _status, ...failure } = outcome;
    return { status: 'error', ...failure };
  }

  const { result, sql } = outcome;
  const risk = kind ? classifyQueryText(sql, kind).risk : undefined;
  if (result.columns.length === 0) {
    return { status: 'command', sql, affectedRows: result.affectedRows ?? 0, durationMs: result.durationMs, ...(risk ? { risk } : {}) };
  }

  return {
    status: 'rows',
    sql,
    columns: result.columns.map((name, index) => toColumnView(name, index, result)),
    rows: result.rows.map((row) => row.map((value) => (value === null || value === undefined ? null : formatValue(value)))),
    isTruncated: result.truncated,
    durationMs: result.durationMs,
    ...(risk ? { risk } : {}),
  };
}

function toColumnView(name: string, index: number, result: QueryResult): ResultColumnView {
  const values = result.rows.map((row) => row[index]).filter((value) => value !== null && value !== undefined);
  const typeName = result.columnTypes?.[index];
  return { name, isNumeric: values.length > 0 && values.every(isNumericValue), ...(typeName ? { typeName } : {}) };
}

function isNumericValue(value: unknown): boolean {
  if (typeof value === 'number' || typeof value === 'bigint') {
    return true;
  }
  return typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value));
}
