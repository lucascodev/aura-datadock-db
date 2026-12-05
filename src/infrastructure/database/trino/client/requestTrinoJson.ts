import { request as requestHttp } from 'node:http';
import { request as requestHttps } from 'node:https';
import type { TrinoEndpoint } from '../model/TrinoEndpoint';
import type { TrinoHttpRequest, TrinoHttpResponse } from '../model/TrinoHttp';

type ReviverContext = { readonly source?: string };

// JSON numbers past 2^53 lose digits when parsed. Node 21 and later hand the reviver the source text of each
// value, so a BIGINT that a number cannot hold keeps its digits as text, as the other drivers show it.
function keepLargeIntegers(_key: string, value: unknown, context?: ReviverContext): unknown {
  if (typeof value === 'number' && Number.isInteger(value) && !Number.isSafeInteger(value) && context?.source) {
    return context.source;
  }
  return value;
}

// Errors of the HTTP layer, such as 401 or a proxy page, come as plain text and are kept as text.
function parseBody(text: string, contentType: string | undefined): unknown {
  if (!text || !contentType?.includes('json')) {
    return text || undefined;
  }
  return JSON.parse(text, keepLargeIntegers as Parameters<typeof JSON.parse>[1]);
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
