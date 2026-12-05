// Endpoints that take a POST only to carry a body and change nothing: searches, counts, SQL and the like.
export const READ_ENDPOINT = /\/_(search|msearch|count|mget|explain|validate|field_caps|analyze|termvectors|mtermvectors|sql|ppl|query|eql|rank_eval|knn_search|async_search|pit|render)(\/|$)/;
// A single document, as in /orders/_doc/42.
export const DOCUMENT_PATH = /^\/[^/_][^/]*\/_doc\/[^/]+$/;
export const DELETE_BY_QUERY = /\/_delete_by_query$/;
