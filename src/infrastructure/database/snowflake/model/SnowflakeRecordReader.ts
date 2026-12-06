import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';

/** Runs a catalog query and gives its rows as records keyed by column name in lower case. */
export type SnowflakeRecordReader = (sql: string, params?: readonly CellValue[]) => Promise<Record<string, unknown>[]>;
