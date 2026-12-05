import type { SearchResponse } from '../model/SearchResponse';
import type { SearchRows } from '../model/SearchRows';
import { aggregationsToRows } from './aggregationsToRows';
import { hitsToRows } from './hitsToRows';
import { objectsToRows } from './objectsToRows';
import { sqlToRows } from './sqlToRows';

interface SearchReply {
  readonly count?: unknown;
  readonly hits?: { readonly hits?: Parameters<typeof hitsToRows>[0] };
  readonly aggregations?: Record<string, unknown>;
}

const RESPONSE_COLUMN = 'response';
const STATUS_COLUMN = 'status';
const COUNT_REPLY_COLUMN = 'count';

function textToRows(text: string): SearchRows {
  return { columns: [RESPONSE_COLUMN], rows: text.replace(/\n+$/, '').split('\n').map((line) => [line]) };
}

// The grid follows the shape of the reply: a count, hits, aggregations, SQL rows, a list of objects or one object.
// A reply without a body, as to HEAD, shows its status.
export function toSearchRows(response: SearchResponse, requestedFields?: readonly string[]): SearchRows {
  const { body } = response;
  if (body === '') {
    return { columns: [STATUS_COLUMN], rows: [[response.status]] };
  }
  if (typeof body === 'string') {
    return textToRows(body);
  }
  if (Array.isArray(body)) {
    return objectsToRows(body);
  }
  const reply = body as SearchReply;
  // _count also reports its shards, which only clutter the number.
  if (typeof reply.count === 'number') {
    return { columns: [COUNT_REPLY_COLUMN], rows: [[reply.count]] };
  }
  const hits = reply.hits?.hits;
  if (Array.isArray(hits) && (hits.length > 0 || !reply.aggregations)) {
    return hitsToRows(hits, requestedFields);
  }
  if (reply.aggregations) {
    return aggregationsToRows(reply.aggregations);
  }
  return sqlToRows(body) ?? objectsToRows([body]);
}
