import { request as requestHttp } from 'node:http';
import { request as requestHttps } from 'node:https';
import { parseExactJson } from '../../http/client/parseExactJson';
import type { TrinoEndpoint } from '../model/TrinoEndpoint';
import type { TrinoHttpRequest, TrinoHttpResponse } from '../model/TrinoHttp';

// Errors of the HTTP layer, such as 401 or a proxy page, come as plain text and are kept as text.
function parseBody(text: string, contentType: string | undefined): unknown {
  if (!text || !contentType?.includes('json')) {
    return text || undefined;
  }
  return parseExactJson(text);
}

export function requestTrinoJson(endpoint: TrinoEndpoint, http: TrinoHttpRequest): Promise<TrinoHttpResponse> {
  const send = http.url.startsWith('https:') ? requestHttps : requestHttp;
  return new Promise((resolve, reject) => {
    const outgoing = send(http.url, { method: http.method, headers: http.headers, ...endpoint.tls }, (incoming) => {
      const chunks: Buffer[] = [];
      incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
      incoming.on('error', reject);
      incoming.on('end', () => {
        const status = incoming.statusCode ?? 0;
        try {
          resolve({ status, headers: incoming.headers, body: parseBody(Buffer.concat(chunks).toString('utf8'), incoming.headers['content-type']) });
        } catch (error) {
          reject(error);
        }
      });
    });
    outgoing.on('error', reject);
    outgoing.end(http.body);
  });
}
