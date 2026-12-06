/** A column of a result as the SQL API describes it: its name, its type in lower case, and the scale of numbers. */
export interface SnowflakeColumn {
  readonly name: string;
  readonly type: string;
  readonly scale?: number | null;
  readonly precision?: number | null;
  readonly length?: number | null;
}
