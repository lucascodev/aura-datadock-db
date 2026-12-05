import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { parseExactJson } from '../../http/client/parseExactJson';

// A search that names its _source fields gets its columns in that order, even for documents missing some of them.
// A body of several JSON lines, as _bulk takes, names no fields.
export function readRequestedFields(request: SearchRequest): string[] | undefined {
  if (request.body === undefined || request.isNdjson) {
    return undefined;
  }
  const source = (parseExactJson(request.body) as { _source?: unknown })?._source;
  return Array.isArray(source) && source.every((field) => typeof field === 'string') ? source : undefined;
}
