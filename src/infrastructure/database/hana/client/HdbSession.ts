import type { Client, ExecuteResult, ResultSet, Statement } from 'hdb';
import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';
import type { HanaOutcome } from '../model/HanaOutcome';
import type { HanaRowBatch } from '../model/HanaRowBatch';
import type { HanaSession } from '../model/HanaSession';
import { readResultSet } from './readResultSet';
import { streamResultSet } from './streamResultSet';

const AS_ARRAYS = { rowsAsArray: true } as const;

function isResultSet(result: ExecuteResult): result is ResultSet {
  return typeof result === 'object' && result !== null;
}

function settle(resolve: () => void, reject: (error: Error) => void): (error: Error | null) => void {
  return (error) => (error ? reject(error) : resolve());
}

// A session of hdb with promises. Statements with values are prepared, run and dropped; rows come as arrays, so two
// columns of the same name both show.
export class HdbSession implements HanaSession {
  constructor(private readonly client: Client) {}

  async run(sql: string, params: readonly CellValue[], maxRows: number): Promise<HanaOutcome> {
    return this.withResult(sql, params, async (result) => (isResultSet(result) ? readResultSet(result, maxRows) : { columns: [], columnTypes: [], rows: [], truncated: false, affectedRows: typeof result === 'number' ? result : undefined }));
  }

  async *stream(sql: string, params: readonly CellValue[], batchSize: number): AsyncIterable<HanaRowBatch> {
    const statement = await this.prepare(sql);
    try {
      const result = await new Promise<ExecuteResult>((resolve, reject) => statement.execute([...params], AS_ARRAYS, (error, value) => (error ? reject(error) : resolve(value))));
      if (isResultSet(result)) {
        yield* streamResultSet(result, batchSize);
      }
    } finally {
      statement.drop();
    }
  }

  setAutoCommit(isOn: boolean): void {
    this.client.setAutoCommit(isOn);
  }

  commit(): Promise<void> {
    return new Promise((resolve, reject) => this.client.commit(settle(resolve, reject)));
  }

  rollback(): Promise<void> {
    return new Promise((resolve, reject) => this.client.rollback(settle(resolve, reject)));
  }

  close(): void {
    this.client.close();
  }

  onClose(listener: () => void): void {
    this.client.on('close', listener);
  }

  private prepare(sql: string): Promise<Statement> {
    return new Promise((resolve, reject) => this.client.prepare(sql, (error, statement) => (error ? reject(error) : resolve(statement))));
  }

  private async withResult<T>(sql: string, params: readonly CellValue[], use: (result: ExecuteResult) => Promise<T>): Promise<T> {
    if (params.length === 0) {
      return use(await new Promise<ExecuteResult>((resolve, reject) => this.client.execute(sql, AS_ARRAYS, (error, result) => (error ? reject(error) : resolve(result)))));
    }
    const statement = await this.prepare(sql);
    try {
      return await use(await new Promise<ExecuteResult>((resolve, reject) => statement.execute([...params], AS_ARRAYS, (error, result) => (error ? reject(error) : resolve(result)))));
    } finally {
      statement.drop();
    }
  }
}
