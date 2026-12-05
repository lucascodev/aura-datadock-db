/** The table a statement works on and the column each ? stands for, in order. */
export interface ParameterColumns {
  readonly keyspace: string;
  readonly table: string;
  readonly columns: readonly string[];
}
