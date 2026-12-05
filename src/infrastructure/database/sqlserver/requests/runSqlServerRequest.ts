import { Request, type Connection } from 'tedious';
import type { SqlServerColumnValue, SqlServerMetadataEvent } from '../model/SqlServerColumn';
import { toColumnNames } from './toColumnNames';
import { toColumnTypes } from './toColumnTypes';
import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { SqlServerOutcome } from '../model/SqlServerOutcome';
import { bindSqlServerParameters } from './bindSqlServerParameters';
import { readSqlServerValue } from './readSqlServerValue';
import { l10n } from '../../../../domain/i18n/translation/l10n';

const CANCELLED = 'ECANCEL';

interface RequestOptions {
  /** Stops reading after this many rows, cancelling the rest on the server. */
  readonly maxRows?: number;
  /** A batch takes several statements and no parameters; otherwise the statement runs through sp_executesql. */
  readonly isBatch: boolean;
  /**
   * Fails when the server ran more than one statement. T-SQL accepts several statements in one call, even without
   * semicolons, so the count of finished statements is the only reliable check. Triggers add to it, so it suits reads only.
   */
  readonly isSingleStatement?: boolean;
}

type Executable = Pick<ParameterizedStatement, 'sql' | 'params'>;

export function runSqlServerRequest(connection: Connection, statement: Executable, options: RequestOptions): Promise<SqlServerOutcome> {
  return new Promise((resolve, reject) => {
    const collector = new ResultCollector(connection, options.maxRows);
    const request = new Request(statement.sql, (error, rowCount) => {
      if (error && !collector.isOwnCancel(error)) {
        reject(error);
        return;
      }
      if (options.isSingleStatement && collector.statements > 1) {
        reject(new Error(l10n.t('Only one statement can run here.')));
        return;
      }
      resolve(collector.finish(rowCount ?? 0));
    });
    request.on('columnMetadata', (metadata: SqlServerMetadataEvent) => collector.addResultSet(toColumnNames(metadata), toColumnTypes(metadata)));
    request.on('row', (values: SqlServerColumnValue[]) => collector.addRow(values));
    request.on('doneInProc', () => collector.countStatement());
    bindSqlServerParameters(request, statement.params);
    if (options.isBatch) {
      connection.execSqlBatch(request);
    } else {
      connection.execSql(request);
    }
  });
}

// Only the first result set is kept, like in the other drivers.
class ResultCollector {
  private columns?: string[];
  private columnTypes: string[] = [];
  private resultSets = 0;
  private truncated = false;
  private readonly rows: unknown[][] = [];
  private finishedStatements = 0;

  constructor(
    private readonly connection: Connection,
    private readonly maxRows: number | undefined,
  ) {}

  addResultSet(columns: string[], columnTypes: string[]): void {
    this.resultSets++;
    if (!this.columns) {
      this.columns = columns;
      this.columnTypes = columnTypes;
    }
  }

  addRow(values: readonly SqlServerColumnValue[]): void {
    if (this.resultSets > 1 || this.truncated) {
      return;
    }
    if (this.rows.length === this.maxRows) {
      this.truncated = true;
      this.connection.cancel();
      return;
    }
    this.rows.push(values.map(readSqlServerValue));
  }

  get statements(): number {
    return this.finishedStatements;
  }

  countStatement(): void {
    this.finishedStatements++;
  }

  isOwnCancel(error: Error): boolean {
    return this.truncated && (error as Error & { code?: string }).code === CANCELLED;
  }

  finish(rowCount: number): SqlServerOutcome {
    return { columns: this.columns ?? [], columnTypes: this.columnTypes, rows: this.rows, rowCount, truncated: this.truncated };
  }
}
