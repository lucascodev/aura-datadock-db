import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { sendHttpRequest } from '../../http/client/sendHttpRequest';
import type { SearchEndpoint } from '../model/SearchEndpoint';
import type { SearchResponse } from '../model/SearchResponse';

function toHeaders(endpoint: SearchEndpoint, request: SearchRequest): Record<string, string> {
  return {
    accept: 'application/json',
    ...(request.body === undefined ? {} : { 'content-type': request.isNdjson ? 'application/x-ndjson' : 'application/json' }),
    ...(endpoint.authorization ? { authorization: endpoint.authorization } : {}),
  };
}

// Aborting closes the connection, which also cancels a search still running on the server.
export function sendSearchRequest(endpoint: SearchEndpoint, request: SearchRequest, signal?: AbortSignal): Promise<SearchResponse> {
  return sendHttpRequest({ method: request.method, url: `${endpoint.baseUrl}${request.path}`, headers: toHeaders(endpoint, request), body: request.body, tls: endpoint.tls, signal });
}
