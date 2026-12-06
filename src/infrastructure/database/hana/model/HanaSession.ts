import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';
import type { HanaOutcome } from './HanaOutcome';
import type { HanaRowBatch } from './HanaRowBatch';

/** A session of SAP HANA as the adapter uses it, so the adapter can be tested without a server. */
export interface HanaSession {
  run(sql: string, params: readonly CellValue[], maxRows: number): Promise<HanaOutcome>;
  stream(sql: string, params: readonly CellValue[], batchSize: number): AsyncIterable<HanaRowBatch>;
  setAutoCommit(isOn: boolean): void;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  close(): void;
  onClose(listener: () => void): void;
}
