import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';

/** Runs a catalog query and gives its rows as records keyed by column name, in upper case as HANA names them. */
export type HanaRecordReader = (sql: string, params: readonly CellValue[]) => Promise<Record<string, unknown>[]>;
