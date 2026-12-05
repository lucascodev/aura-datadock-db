import type { SearchRows } from '../model/SearchRows';
import { objectsToRows } from './objectsToRows';
import { toCellValue } from './toCellValue';

type Aggregation = { readonly buckets?: unknown; readonly value?: unknown; readonly value_as_string?: string };
type Bucket = Record<string, unknown> & { readonly key?: unknown; readonly key_as_string?: string; readonly doc_count?: number };

const KEY_COLUMN = 'key';
const COUNT_COLUMN = 'doc_count';

function toBuckets(buckets: unknown): Bucket[] {
  return Array.isArray(buckets) ? (buckets as Bucket[]) : Object.entries(buckets as Record<string, Bucket>).map(([key, bucket]) => ({ ...bucket, key }));
}

// A metric shows its value, and anything else its JSON.
function toAggregationValue(aggregation: unknown): unknown {
  const metric = aggregation as Aggregation;
  return typeof aggregation === 'object' && aggregation !== null && 'value' in metric ? (metric.value_as_string ?? metric.value) : toCellValue(aggregation);
}

// The first aggregation with buckets becomes one row per bucket, with the metrics inside each bucket as columns,
// ready for a chart; without buckets, the metrics make one row.
export function aggregationsToRows(aggregations: Record<string, unknown>): SearchRows {
  const bucketed = Object.values(aggregations).find((aggregation) => (aggregation as Aggregation | null)?.buckets !== undefined) as Aggregation | undefined;
  if (!bucketed) {
    return objectsToRows([Object.fromEntries(Object.entries(aggregations).map(([name, aggregation]) => [name, toAggregationValue(aggregation)]))]);
  }
  const buckets = toBuckets(bucketed.buckets);
  const metrics = [...new Set(buckets.flatMap((bucket) => Object.keys(bucket).filter((name) => typeof bucket[name] === 'object' && bucket[name] !== null)))];
  return {
    columns: [KEY_COLUMN, COUNT_COLUMN, ...metrics],
    rows: buckets.map((bucket) => [bucket.key_as_string ?? toCellValue(bucket.key), bucket.doc_count ?? null, ...metrics.map((name) => toAggregationValue(bucket[name]))]),
  };
}
