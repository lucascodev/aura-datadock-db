import type { SnowflakeColumn } from './SnowflakeColumn';

/** Every value of a result comes as text, or null. */
export type SnowflakeCell = string | null;

/** A reply of the SQL API: the first partition of a result with its columns, or the state of a statement still
 * running, or the rows of a later partition alone. */
export interface SnowflakeReply {
  readonly code?: string;
  readonly message?: string;
  readonly statementHandle?: string;
  readonly resultSetMetaData?: {
    readonly numRows?: number;
    readonly partitionInfo?: readonly { readonly rowCount: number }[];
    readonly rowType: readonly SnowflakeColumn[];
  };
  readonly data?: readonly (readonly SnowflakeCell[])[];
  readonly stats?: {
    readonly numRowsInserted?: number;
    readonly numRowsUpdated?: number;
    readonly numRowsDeleted?: number;
  };
}
