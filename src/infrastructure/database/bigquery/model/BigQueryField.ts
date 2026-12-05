/** A column of a table or a result, as the API describes it; a RECORD holds fields of its own. */
export interface BigQueryField {
  readonly name: string;
  readonly type: string;
  readonly mode?: 'NULLABLE' | 'REQUIRED' | 'REPEATED';
  readonly fields?: readonly BigQueryField[];
}
