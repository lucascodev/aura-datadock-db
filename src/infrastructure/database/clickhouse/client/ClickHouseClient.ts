import { randomUUID } from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { ClickHouseEndpoint } from '../model/ClickHouseEndpoint';
import type { ClickHouseBatch, ClickHouseOutcome } from '../model/ClickHouseOutcome';
import type { ClickHouseResponse } from '../model/ClickHouseResponse';
import { postClickHouse } from './postClickHouse';
import { readJsonLines } from './readJsonLines';

// Names, then types, then one row per line: the header tells the columns even when no row comes.
const RESULT_FORMAT = 'JSONCompactEachRowWithNamesAndTypes';
const NULL_PARAMETER = '\\N';
// Read-only for data and structure, while still letting each request carry its own settings.
const READ_ONLY_KEEPING_SETTINGS = '2';
const KILL_SQL = 'KILL QUERY WHERE query_id = {id:String} ASYNC';

// Parameter values travel in the URL in the escaped TSV form, where NULL is \N.
function escapeParameter(value: CellValue): string {
  return value === null ? NULL_PARAMETER : value.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n');
}

function readWrittenRows(headers: IncomingHttpHeaders): number | undefined {
  const summary = headers['x-clickhouse-summary'];
  const written = typeof summary === 'string' ? Number((JSON.parse(summary) as { written_rows?: string }).written_rows) : NaN;
  return Number.isFinite(written) ? written : undefined;
}

// Each statement is a POST to the HTTP interface, with the rows streamed back as JSON lines and read as they come.
// Closing the request stops a read on the server; cancelling also sends KILL QUERY for the id of the running query.
export class ClickHouseClient {
  private running?: { readonly queryId: string; readonly response: ClickHouseResponse };
  private isReadOnly = false;
  private readonly canceled = new WeakSet<ClickHouseResponse>();

  constructor(private readonly endpoint: ClickHouseEndpoint) {}

  makeReadOnly(): void {
    this.isReadOnly = true;
  }

  async execute(sql: string, params: readonly CellValue[], maxRows: number): Promise<ClickHouseOutcome> {
    const rows: unknown[][] = [];
    let header: Omit<ClickHouseBatch, 'rows'> = { columns: [], columnTypes: [] };
    const response = this.start(sql, params);
    try {
      const incoming = await response.incoming;
      const lines = readJsonLines(incoming);
      header = await this.readHeader(lines);
      for await (const row of lines) {
        if (rows.length === maxRows) {
          return { ...header, rows, truncated: true };
        }
        rows.push(row);
      }
      return { ...header, rows, truncated: false, writtenRows: readWrittenRows(incoming.headers) };
    } catch (error) {
      throw this.explainFailure(error, response);
    } finally {
      this.finish(response);
    }
  }

  async *batches(sql: string, params: readonly CellValue[], batchSize: number): AsyncGenerator<ClickHouseBatch> {
    const response = this.start(sql, params);
    try {
      const lines = readJsonLines(await response.incoming);
      const header = await this.readHeader(lines);
      let rows: unknown[][] = [];
      for await (const row of lines) {
        rows.push(row);
        if (rows.length === batchSize) {
          yield { ...header, rows };
          rows = [];
        }
      }
      yield { ...header, rows };
    } catch (error) {
      throw this.explainFailure(error, response);
    } finally {
      this.finish(response);
    }
  }

  async cancel(): Promise<void> {
    const running = this.running;
    this.running = undefined;
    if (!running) {
      return;
    }
    this.canceled.add(running.response);
    running.response.abort();
    const query = new URLSearchParams({ param_id: running.queryId });
    const kill = await postClickHouse(this.endpoint, query, KILL_SQL).incoming;
    kill.resume();
  }

  private start(sql: string, params: readonly CellValue[]): ClickHouseResponse {
    const queryId = randomUUID();
    const response = postClickHouse(this.endpoint, this.toQuery(queryId, params), sql);
    this.running = { queryId, response };
    return response;
  }

  // A cancelled request ends with the error of a closed socket; the user only needs to know it was cancelled.
  private explainFailure(error: unknown, response: ClickHouseResponse): unknown {
    return this.canceled.has(response) ? new Error(l10n.t('The query was canceled.')) : error;
  }

  private finish(response: ClickHouseResponse): void {
    response.abort();
    if (this.running?.response === response) {
      this.running = undefined;
    }
  }

  private async readHeader(lines: AsyncGenerator<unknown[]>): Promise<Omit<ClickHouseBatch, 'rows'>> {
    const names = await lines.next();
    const types = names.done ? names : await lines.next();
    return {
      columns: names.done ? [] : names.value.map(String),
      columnTypes: types.done ? [] : types.value.map(String),
    };
  }

  private toQuery(queryId: string, params: readonly CellValue[]): URLSearchParams {
    const query = new URLSearchParams({
      database: this.endpoint.database,
      query_id: queryId,
      default_format: RESULT_FORMAT,
      // 64-bit integers and decimals come as text, so none loses digits in JSON.
      output_format_json_quote_64bit_integers: '1',
      output_format_json_quote_decimals: '1',
      cancel_http_readonly_queries_on_client_close: '1',
    });
    if (this.isReadOnly) {
      query.set('readonly', READ_ONLY_KEEPING_SETTINGS);
    }
    params.forEach((value, index) => query.set(`param_p${index + 1}`, escapeParameter(value)));
    return query;
  }
}
