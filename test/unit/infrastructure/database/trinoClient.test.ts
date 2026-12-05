import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { TrinoClient } from '../../../../src/infrastructure/database/trino/client/TrinoClient';

type Handler = (request: IncomingMessage, body: string, response: ServerResponse) => void;

let server: Server | undefined;
const requests: { method?: string; url?: string; headers: IncomingMessage['headers']; body: string }[] = [];

async function startTrino(handler: Handler): Promise<string> {
  requests.length = 0;
  server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk: Buffer) => (body += chunk.toString()));
    request.on('end', () => {
      requests.push({ method: request.method, url: request.url, headers: request.headers, body });
      handler(request, body, response);
    });
  });
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

function client(baseUrl: string): TrinoClient {
  return new TrinoClient({ baseUrl, user: 'ana', tls: {} }, 'tpch', 'tiny');
}

function reply(response: ServerResponse, body: string, headers: Record<string, string> = {}): void {
  response.writeHead(200, { 'Content-Type': 'application/json', ...headers });
  response.end(body);
}

afterEach(async () => {
  await new Promise((resolve) => server?.close(resolve));
});

describe('TrinoClient', () => {
  it('follows nextUri until the query ends and joins the pages', async () => {
    const baseUrl = await startTrino((request, _body, response) => {
      if (request.method === 'POST') {
        reply(response, JSON.stringify({ id: 'q1', nextUri: `${baseUrl}/v1/statement/q1/1` }));
      } else if (request.url?.endsWith('/1')) {
        reply(response, JSON.stringify({ id: 'q1', nextUri: `${baseUrl}/v1/statement/q1/2`, columns: [{ name: 'n', type: 'bigint' }], data: [[1], [2]] }));
      } else {
        reply(response, '{"id":"q1","columns":[{"name":"n","type":"bigint"}],"data":[[9007199254740993]]}');
      }
    });
    const outcome = await client(baseUrl).execute('SELECT n FROM t', 10);
    expect(outcome).toEqual({ columns: ['n'], columnTypes: ['bigint'], rows: [[1], [2], ['9007199254740993']], truncated: false, updateCount: undefined });
    expect(requests[0]).toMatchObject({ method: 'POST', url: '/v1/statement', body: 'SELECT n FROM t' });
    expect(requests[0].headers).toMatchObject({ 'x-trino-user': 'ana', 'x-trino-catalog': 'tpch', 'x-trino-schema': 'tiny' });
  });

  it('stops at the row limit and cancels the rest of the query', async () => {
    const baseUrl = await startTrino((request, _body, response) => {
      if (request.method === 'DELETE') {
        response.writeHead(204).end();
        return;
      }
      reply(response, JSON.stringify({ id: 'q2', nextUri: `${baseUrl}/v1/statement/q2/next`, columns: [{ name: 'n', type: 'integer' }], data: [[1], [2], [3]] }));
    });
    const outcome = await client(baseUrl).execute('SELECT n FROM big', 2);
    expect(outcome).toMatchObject({ rows: [[1], [2]], truncated: true });
    expect(requests.at(-1)).toMatchObject({ method: 'DELETE', url: '/v1/statement/q2/next' });
  });

  it('reports where an error is, as an offset into the statement', async () => {
    const baseUrl = await startTrino((_request, _body, response) => {
      reply(response, JSON.stringify({ id: 'q3', error: { message: "Column 'nope' cannot be resolved", errorName: 'COLUMN_NOT_FOUND', errorLocation: { lineNumber: 2, columnNumber: 8 } } }));
    });
    await expect(client(baseUrl).execute('SELECT 1,\nSELECT nope', 10)).rejects.toMatchObject({ message: "Column 'nope' cannot be resolved", position: 18 });
  });

  it('keeps the catalog and schema a USE statement sets', async () => {
    const baseUrl = await startTrino((_request, _body, response) => {
      reply(response, '{"id":"q4","updateType":"USE"}', { 'X-Trino-Set-Catalog': 'memory', 'X-Trino-Set-Schema': 'default' });
    });
    const trino = client(baseUrl);
    await trino.execute('USE memory.default', 10);
    await trino.execute('SELECT 1', 10);
    expect(requests[1].headers).toMatchObject({ 'x-trino-catalog': 'memory', 'x-trino-schema': 'default' });
  });

  it('says when the user or password is refused', async () => {
    const baseUrl = await startTrino((_request, _body, response) => {
      response.writeHead(401, { 'Content-Type': 'text/plain' }).end('Unauthorized');
    });
    await expect(client(baseUrl).execute('SELECT 1', 10)).rejects.toThrow('Trino refused the user or the password.');
  });
});
