import { request as requestHttp, type IncomingMessage } from 'node:http';
import { request as requestHttps } from 'node:https';
import type { ClickHouseEndpoint } from '../model/ClickHouseEndpoint';
import type { ClickHouseResponse } from '../model/ClickHouseResponse';
import { toClickHouseError } from './toClickHouseError';
import { HTTP_OK } from '../../constants/httpOk';

function readText(incoming: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
    incoming.on('error', reject);
    incoming.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  });
}

// Sends one statement as the body; settings and parameters go in the URL. The answer resolves once the status is
// known, with the rows still streaming, and rejects with the exception text of ClickHouse when it is an error.
export function postClickHouse(endpoint: ClickHouseEndpoint, query: URLSearchParams, sql: string): ClickHouseResponse {
  const url = `${endpoint.baseUrl}/?${query.toString()}`;
  const send = url.startsWith('https:') ? requestHttps : requestHttp;
  const headers = { 'X-ClickHouse-User': endpoint.user, ...(endpoint.password ? { 'X-ClickHouse-Key': endpoint.password } : {}), 'Content-Type': 'text/plain; charset=utf-8' };
  let abort: () => void = () => undefined;
  const incoming = new Promise<IncomingMessage>((resolve, reject) => {
    const outgoing = send(url, { method: 'POST', headers, ...endpoint.tls }, (answer) => {
      if (answer.statusCode === HTTP_OK) {
        resolve(answer);
        return;
      }
      readText(answer).then((text) => reject(toClickHouseError(text)), reject);
    });
    abort = () => outgoing.destroy();
    outgoing.on('error', reject);
    outgoing.end(sql);
  });
  return { incoming, abort: () => abort() };
}
