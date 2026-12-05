import { Request, type Connection } from 'tedious';
import type { SqlServerColumnValue, SqlServerMetadataEvent } from '../model/SqlServerColumn';
import { toColumnNames } from './toColumnNames';
import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import { bindSqlServerParameters } from './bindSqlServerParameters';
import { readSqlServerValue } from './readSqlServerValue';

// Reads a statement in batches, pausing the server whenever a full batch waits to be consumed.
export class SqlServerRowStream {
  private columns: readonly string[] = [];
  private readonly buffer: unknown[][] = [];
  private isDone = false;
  private failure?: Error;
  private wake?: () => void;
  private readonly request: Request;

  constructor(
    private readonly connection: Connection,
    statement: ParameterizedStatement,
    private readonly batchSize: number,
  ) {
    this.request = new Request(statement.sql, (error) => {
      this.failure = error ?? undefined;
      this.isDone = true;
      this.notify();
    });
    this.request.on('columnMetadata', (metadata: SqlServerMetadataEvent) => {
      this.columns = toColumnNames(metadata);
    });
    this.request.on('row', (values: SqlServerColumnValue[]) => this.addRow(values));
    bindSqlServerParameters(this.request, statement.params);
  }

  async *batches(): AsyncIterable<RowBatch> {
    this.connection.execSql(this.request);
    let hasYielded = false;
    while (true) {
      await this.waitForBatch();
      if (this.failure) {
        throw this.failure;
      }
      if (this.buffer.length < this.batchSize) {
        if (this.buffer.length > 0 || !hasYielded) {
          yield { columns: this.columns, rows: this.buffer.splice(0) };
        }
        return;
      }
      yield { columns: this.columns, rows: this.buffer.splice(0, this.batchSize) };
      hasYielded = true;
      this.request.resume();
    }
  }

  private addRow(values: readonly SqlServerColumnValue[]): void {
    this.buffer.push(values.map(readSqlServerValue));
    if (this.buffer.length >= this.batchSize) {
      this.request.pause();
      this.notify();
    }
  }

  private async waitForBatch(): Promise<void> {
    while (!this.isDone && this.buffer.length < this.batchSize) {
      await new Promise<void>((resolve) => {
        this.wake = resolve;
      });
    }
  }

  private notify(): void {
    this.wake?.();
    this.wake = undefined;
  }
}
