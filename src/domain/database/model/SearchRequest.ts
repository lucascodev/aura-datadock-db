// A request to the REST API of a search engine, as written in the Dev Tools console: a method, a path with its
// query string, and the body. A body of several JSON lines, as _bulk takes, goes as newline-delimited JSON.
export interface SearchRequest {
  readonly method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'HEAD' | 'PATCH';
  readonly path: string;
  readonly body?: string;
  readonly isNdjson: boolean;
}
