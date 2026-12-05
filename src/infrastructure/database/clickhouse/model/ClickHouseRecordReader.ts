import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';

/** Runs a catalog query and returns each row as an object keyed by column name. */
export type ClickHouseRecordReader = (sql: string, params: readonly CellValue[]) => Promise<Record<string, unknown>[]>;
