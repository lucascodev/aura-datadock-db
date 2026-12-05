export interface CommandOptions {
  /** Reads stop after this many documents and report the rest as truncated. */
  readonly maxRows?: number;
  readonly signal?: AbortSignal;
}
