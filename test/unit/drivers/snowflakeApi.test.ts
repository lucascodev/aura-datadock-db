import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import type { ConnectionTarget } from '../../../src/domain/connection/model/ConnectionTarget';
import { SnowflakeAdapter } from '../../../src/infrastructure/database/snowflake/adapter/SnowflakeAdapter';

interface Received {
  readonly method: string;
  readonly url: string;
  readonly headers: IncomingMessage['headers'];
  readonly body: Record<string, unknown>;
}

type Handler = (request: Received, response: ServerResponse) => void;

const rowType = [{ name: 'ID', type: 'fixed', scale: 0 }, { name: 'STATUS', type: 'text' }];

function json(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

// A stand-in for the SQL API of an account, answering each request with the handler of the test.
async function fakeApi(handler: Handler): Promise<{ port: number; received: Received[]; close: () => void }> {
  const received: Received[] = [];
  const server = createServer((request, response) => {
    let text = '';
    request.on('data', (chunk) => (text += chunk));
    request.on('end', () => {
      const entry = { method: request.method ?? '', url: request.url ?? '', headers: request.headers, body: text ? (JSON.parse(text) as Record<string, unknown>) : {} };
      received.push(entry);
      handler(entry, response);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { port: (server.address() as AddressInfo).port, received, close: () => server.close() };
}

function toTarget(port: number, changes: Partial<ConnectionTarget> = {}): ConnectionTarget {
  return {
    id: 'sf', key: 'saved:sf', name: 'sf', detail: '', source: 'saved', kind: 'snowflake', host: '127.0.0.1', port, user: 'analyst', password: 'pat-123', database: 'shop',
    options: { warehouse: 'compute_wh', role: '"Analyst"' }, credentialSource: 'secret-storage', isRemote: true, isReadOnly: false, tls: { mode: 'off' }, ...changes,
  };
}

describe('Snowflake adapter against the SQL API', () => {
  let close = (): void => undefined;
  afterEach(() => close());

  it('sends the token, the context and the bindings, waits for a long statement and reads every partition it needs', async () => {
    const api = await fakeApi((request, response) => {
      if (request.method === 'POST') {
        json(response, 202, { code: '333334', statementHandle: 'h-1' });
      } else if (!request.url.includes('partition=')) {
        json(response, 200, { statementHandle: 'h-1', resultSetMetaData: { rowType, partitionInfo: [{ rowCount: 2 }, { rowCount: 2 }, { rowCount: 2 }] }, data: [['1', 'paid'], ['2', 'paid']] });
      } else {
        response.writeHead(200, { 'content-type': 'application/json', 'content-encoding': 'gzip' });
        response.end(gzipSync(JSON.stringify({ data: [['3', 'paid'], ['4', 'open']] })));
      }
    });
    close = api.close;
    const adapter = new SnowflakeAdapter(toTarget(api.port));
    const result = await adapter.queryPage({ sql: 'SELECT id, status FROM orders WHERE status = ?', params: ['paid'], preview: '' });
    expect(result.columns).toEqual(['ID', 'STATUS']);
    expect(result.columnTypes).toEqual(['NUMBER', 'VARCHAR']);
    expect(result.rows).toEqual([[1, 'paid'], [2, 'paid'], [3, 'paid'], [4, 'open'], [3, 'paid'], [4, 'open']]);
    const [submit, poll] = api.received;
    expect(submit.headers.authorization).toBe('Bearer pat-123');
    expect(submit.headers['x-snowflake-authorization-token-type']).toBe('PROGRAMMATIC_ACCESS_TOKEN');
    expect(submit.body).toMatchObject({ statement: 'SELECT id, status FROM orders WHERE status = ?', database: 'SHOP', warehouse: 'COMPUTE_WH', role: 'Analyst', bindings: { 1: { type: 'TEXT', value: 'paid' } } });
    expect(poll.url).toBe('/api/v2/statements/h-1');
  });

  it('stops asking for partitions once it has the rows it wants', async () => {
    const api = await fakeApi((_request, response) => json(response, 200, { statementHandle: 'h-2', resultSetMetaData: { rowType, partitionInfo: [{ rowCount: 2 }, { rowCount: 2 }] }, data: [['1', 'a'], ['2', 'b']] }));
    close = api.close;
    const result = await new SnowflakeAdapter(toTarget(api.port)).runQuery('SELECT id, status FROM orders', 1);
    expect(result).toMatchObject({ rows: [[1, 'a']], truncated: true });
    expect(api.received).toHaveLength(1);
  });

  it('keeps a USE that succeeded for the statements after it', async () => {
    const api = await fakeApi((_request, response) => json(response, 200, { resultSetMetaData: { rowType: [{ name: 'status', type: 'text' }] }, data: [['Statement executed successfully.']] }));
    close = api.close;
    const adapter = new SnowflakeAdapter(toTarget(api.port));
    await adapter.runQuery('USE WAREHOUSE reporting_wh', 10);
    await adapter.runQuery('SELECT 1', 10);
    expect(api.received[1].body).toMatchObject({ warehouse: 'REPORTING_WH', role: 'Analyst' });
  });

  it('reports an error of the API with its code and the place in the statement', async () => {
    const api = await fakeApi((_request, response) => json(response, 422, { code: '002003', message: "SQL compilation error:\nObject 'ORDERZ' does not exist or not authorized. line 1 at position 14" }));
    close = api.close;
    await expect(new SnowflakeAdapter(toTarget(api.port)).runQuery('SELECT * FROM orderz', 10)).rejects.toMatchObject({ message: expect.stringContaining('(002003)'), position: 15 });
  });

  it('cancels the statement running on the server', async () => {
    const api = await fakeApi((request, response) => {
      if (request.url.endsWith('/cancel')) {
        json(response, 200, { code: '000000' });
      } else {
        json(response, 202, { code: '333334', statementHandle: 'h-3' });
      }
    });
    close = api.close;
    const adapter = new SnowflakeAdapter(toTarget(api.port));
    const outcome = expect(adapter.runQuery('SELECT SYSTEM$WAIT(60)', 10)).rejects.toThrow('canceled');
    await new Promise((resolve) => setTimeout(resolve, 100));
    await adapter.cancelRunningQuery();
    await outcome;
    expect(api.received.some((request) => request.method === 'POST' && request.url === '/api/v2/statements/h-3/cancel')).toBe(true);
  });

  it('lists databases with quotes only when a name is not all upper case', async () => {
    const api = await fakeApi((_request, response) => json(response, 200, { resultSetMetaData: { rowType: [{ name: 'created_on', type: 'timestamp_ltz' }, { name: 'name', type: 'text' }] }, data: [['0', 'SHOP'], ['0', 'Legacy']] }));
    close = api.close;
    expect(await new SnowflakeAdapter(toTarget(api.port, { database: undefined })).listDatabases()).toEqual(['SHOP', '"Legacy"']);
  });
});
