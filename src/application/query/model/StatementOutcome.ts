import type { QueryResult } from '../../../domain/database/model/QueryResult';
import type { QueryErrorDetails } from './QueryErrorDetails';

export type StatementOutcome =
  | { readonly status: 'success'; readonly sql: string; readonly result: QueryResult }
  | ({ readonly status: 'failure'; readonly sql: string; readonly durationMs: number } & QueryErrorDetails);
