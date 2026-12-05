/** What sets Elasticsearch and OpenSearch apart for the adapter: the name shown and the paths of their SQL APIs. */
export interface SearchFlavor {
  readonly label: string;
  readonly sqlPath: string;
  /** Shows what a SQL query becomes, without running it. */
  readonly sqlExplainPath: string;
}
