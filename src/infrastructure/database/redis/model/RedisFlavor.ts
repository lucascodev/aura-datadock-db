/** What sets Redis and Valkey apart for the adapter: the name shown and the INFO field that holds the version. */
export interface RedisFlavor {
  readonly label: string;
  readonly versionField: string;
}
