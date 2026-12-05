import type { KeyFilter } from './KeyFilter';

/** Which keys of a database a screen reads: those matching a glob pattern and the filters, in the order of their names. */
export interface KeyQuery {
  readonly database: number;
  /** The glob pattern of the group of keys, such as user:*. */
  readonly pattern: string;
  /** A second glob pattern typed in the filter bar, which the keys must match too. */
  readonly match?: string;
  readonly filters: readonly KeyFilter[];
  readonly isDescending: boolean;
}
