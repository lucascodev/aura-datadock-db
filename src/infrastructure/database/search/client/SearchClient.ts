import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { SearchQueryError } from '../errors/SearchQueryError';
import type { SearchEndpoint } from '../model/SearchEndpoint';
import type { SearchResponse } from '../model/SearchResponse';
import { describeSearchError } from './describeSearchError';
import { sendSearchRequest } from './sendSearchRequest';
import { HTTP_BAD_REQUEST } from '../../constants/httpBadRequest';


// The REST API keeps no connection: every request carries its credentials, and a reply of 400 or more is an error.
export class SearchClient {
  constructor(private readonly endpoint: SearchEndpoint) {}

  send(request: SearchRequest, signal?: AbortSignal): Promise<SearchResponse> {
    return sendSearchRequest(this.endpoint, request, signal);
  }

  async read(request: SearchRequest, signal?: AbortSignal): Promise<unknown> {
    const response = await this.send(request, signal);
    this.assertSucceeded(response);
    return response.body;
  }

  assertSucceeded(response: SearchResponse): void {
    if (response.status >= HTTP_BAD_REQUEST) {
      throw new SearchQueryError(describeSearchError(response.status, response.body), response.status);
    }
  }

  readJson(method: SearchRequest['method'], path: string, body?: unknown, signal?: AbortSignal): Promise<unknown> {
    return this.read({ method, path, body: body === undefined ? undefined : JSON.stringify(body), isNdjson: false }, signal);
  }
}
