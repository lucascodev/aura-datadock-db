import type { DriverFieldText } from './DriverFieldText';

/** A setting of a connection that only some drivers have, as the warehouse of Snowflake, kept by its name. */
export interface DriverConnectionOption extends DriverFieldText {
  readonly name: string;
}
