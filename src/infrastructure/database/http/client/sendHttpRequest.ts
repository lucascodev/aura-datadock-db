import { request as requestHttp } from 'node:http';
import { request as requestHttps } from 'node:https';
import { gunzipSync } from 'node:zlib';
import type { HttpReply, HttpRequest } from '../model/HttpExchange';
import { parseExactJson } from './parseExactJson';

// Replies such as an error page of a proxy are plain text and are kept as text.
function parseBody(text: string, contentType: string | undefined): unknown {
  return text && contentType?.includes('json') ? parseExactJson(text) : text;
}

// Some services compress large replies whatever the request asks, as the result partitions of Snowflake.
function decode(body: Buffer, encoding: string | undefined): string {
  return (encoding === 'gzip' ? gunzipSync(body) : body).toString('utf8');
}

// Node sends a GET body without chunked encoding, so the length of any body is given or the server never reads it.
// Aborting closes the connection, which servers such as Elasticsearch take as cancelling the work.
export function sendHttpRequest(request: HttpRequest): Promise<HttpReply> {
  const send = request.url.startsWith('https:') ? requestHttps : requestHttp;
  const headers = request.body === undefined ? request.headers : { ...request.headers, 'content-length': String(Buffer.byteLength(request.body)) };
  return new Promise((resolve, reject) => {
    const outgoing = send(request.url, { method: request.method, headers, signal: request.signal, ...request.tls }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
      incoming.on('error', reject);
      incoming.on('end', () => {
        try {
          resolve({ status: incoming.statusCode ?? 0, body: parseBody(decode(Buffer.concat(chunks), incoming.headers['content-encoding']), incoming.headers['content-type']) });
        } catch (error) {
          reject(error);
        }
      });
    });
    outgoing.on('error', reject);
    outgoing.end(request.body);
  });
}
