/** A reply of the REST API: JSON parsed with large whole numbers kept as text, or the text itself when it is not JSON. */
export interface SearchResponse {
  readonly status: number;
  readonly body: unknown;
}
