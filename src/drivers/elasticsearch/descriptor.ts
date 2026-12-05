import { l10n } from '../../domain/i18n/translation/l10n';
import type { SearchDriverDescriptor } from '../../domain/driver/model/SearchDriverDescriptor';
import { resolveElasticsearchCredentials } from './resolveElasticsearchCredentials';

// Indexes are the tables and documents the rows, edited by _id; mappings are changed in the console, not on screens.
export const elasticsearchDriver: SearchDriverDescriptor = {
  dataModel: 'search',
  id: 'elasticsearch',
  label: 'Elasticsearch',
  monogram: 'Es',
  note: () => l10n.t('Indexes, Query DSL and SQL'),
  category: 'search',
  defaultPort: 9200,
  connectionSchemes: ['elasticsearch'],
  capabilities: { rowEditing: true, structureEditing: false, clientCertificates: true },
  authentication: 'optional',
  docker: {
    // The official image lives on docker.elastic.co and as the elasticsearch image of Docker Hub.
    imagePatterns: [/(^|\/)elasticsearch(:|$)/i],
    resolveCredentials: resolveElasticsearchCredentials,
  },
};
