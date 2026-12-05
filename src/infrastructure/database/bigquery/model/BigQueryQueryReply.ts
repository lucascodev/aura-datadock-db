import type { BigQueryField } from './BigQueryField';

export interface BigQueryCell {
  readonly v: unknown;
}

/** A reply of jobs.query and jobs.getQueryResults: the job, whether it ended, and a page of its rows. */
export interface BigQueryQueryReply {
  readonly jobReference?: { readonly jobId: string; readonly location?: string };
  readonly jobComplete?: boolean;
  readonly schema?: { readonly fields?: readonly BigQueryField[] };
  readonly rows?: readonly { readonly f: readonly BigQueryCell[] }[];
  readonly pageToken?: string;
  readonly numDmlAffectedRows?: string;
  readonly totalBytesProcessed?: string;
  readonly statementType?: string;
  readonly cacheHit?: boolean;
}
