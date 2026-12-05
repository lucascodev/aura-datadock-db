import type { SearchFlavor } from '../model/SearchFlavor';

export const ELASTICSEARCH_FLAVOR: SearchFlavor = { label: 'Elasticsearch', sqlPath: '/_sql', sqlExplainPath: '/_sql/translate' };
export const OPENSEARCH_FLAVOR: SearchFlavor = { label: 'OpenSearch', sqlPath: '/_plugins/_sql', sqlExplainPath: '/_plugins/_sql/_explain' };
