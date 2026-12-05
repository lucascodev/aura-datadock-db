import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { parseExactJson } from '../../http/client/parseExactJson';
import type { SearchClient } from '../client/SearchClient';
import { hitsToRows } from '../results/hitsToRows';

type Hits = Parameters<typeof hitsToRows>[0];
interface ScrollReply {
  readonly _scroll_id?: string;
  readonly hits: { readonly hits: Hits };
}

// How long the server keeps the search between two batches.
const KEEP_ALIVE = '1m';
const SEARCH_PATH = /\/_search$/;

// An export reads every hit with the scroll API, which has no limit of 10,000 hits, and frees the scroll at the end.
export async function* scrollSearch(client: SearchClient, request: SearchRequest, batchSize: number): AsyncIterable<RowBatch> {
  const path = request.path.split('?')[0];
  if (!SEARCH_PATH.test(path)) {
    throw new Error(l10n.t('Only a _search can be exported.'));
  }
  const body = (request.body ? parseExactJson(request.body) : {}) as Record<string, unknown>;
  const fields = Array.isArray(body._source) ? (body._source as string[]) : undefined;
  // A scroll starts at the first hit, so the offset of a page is left out.
  const { from: _offset, ...search } = body;
  let reply = (await client.readJson('POST', `${path}?scroll=${KEEP_ALIVE}`, { ...search, size: batchSize })) as ScrollReply;
  try {
    yield hitsToRows(reply.hits.hits, fields);
    while (reply.hits.hits.length > 0 && reply._scroll_id) {
      reply = (await client.readJson('POST', '/_search/scroll', { scroll: KEEP_ALIVE, scroll_id: reply._scroll_id })) as ScrollReply;
      if (reply.hits.hits.length > 0) {
        yield hitsToRows(reply.hits.hits, fields);
      }
    }
  } finally {
    if (reply._scroll_id) {
      await client.readJson('DELETE', '/_search/scroll', { scroll_id: reply._scroll_id });
    }
  }
}
