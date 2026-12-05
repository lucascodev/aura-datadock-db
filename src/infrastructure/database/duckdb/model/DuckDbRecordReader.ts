import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';

/** Runs a catalog query and returns each row as an object keyed by column name. */
export type DuckDbRecordReader = (sql: string, params: readonly CellValue[]) => Promise<Record<string, unknown>[]>;
