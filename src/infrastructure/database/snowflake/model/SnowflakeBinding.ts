/** A value bound to a ? of a statement, by its position counted from 1. */
export interface SnowflakeBinding {
  readonly type: 'TEXT';
  readonly value: string | null;
}
