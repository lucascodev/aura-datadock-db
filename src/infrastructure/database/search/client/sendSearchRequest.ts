import { request as requestHttp } from 'node:http';
import { request as requestHttps } from 'node:https';
import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { parseExactJson } from '../../http/client/parseExactJson';
import type { SearchEndpoint } from '../model/SearchEndpoint';
import type { SearchResponse } from '../model/SearchResponse';

function toHeaders(endpoint: SearchEndpoint, request: SearchRequest): Record<string, string> {
  return {
    accept: 'application/json',
    // Node sends a GET body without chunked encoding, so the length must be given or the server never reads the body.
    ...(request.body === undefined
      ? {}
      : { 'content-type': request.isNdjson ? 'application/x-ndjson' : 'application/json', 'content-length': String(Buffer.byteLength(request.body)) }),
    ...(endpoint.authorization ? { authorization: endpoint.authorization } : {}),
  };
}

// Replies such as _cat without format=json, or a proxy page, are plain text and are kept as text.
function parseBody(text: string, contentType: string | undefined): unknown {
  return text && contentType?.includes('json') ? parseExactJson(text) : text;
}

// Aborting closes the connection, which also cancels a search still running on the server.
export function sendSearchRequest(endpoint: SearchEndpoint, request: SearchRequest, signal?: AbortSignal): Promise<SearchResponse> {
  const url = `${endpoint.baseUrl}${request.path}`;
  const send = url.startsWith('https:') ? requestHttps : requestHttp;
  return new Promise((resolve, reject) => {
    const outgoing = send(url, { method: request.method, headers: toHeaders(endpoint, request), signal, ...endpoint.tls }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
      incoming.on('error', reject);
      incoming.on('end', () => {
        try {
          resolve({ status: incoming.statusCode ?? 0, body: parseBody(Buffer.concat(chunks).toString('utf8'), incoming.headers['content-type']) });
        } catch (error) {
          reject(error);
        }
      });
    });
    outgoing.on('error', reject);
    outgoing.end(request.body);
  });
}
