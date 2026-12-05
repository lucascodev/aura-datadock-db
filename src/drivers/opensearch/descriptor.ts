import { l10n } from '../../domain/i18n/translation/l10n';
import type { SearchDriverDescriptor } from '../../domain/driver/model/SearchDriverDescriptor';
import { resolveOpenSearchCredentials } from './resolveOpenSearchCredentials';

// The fork of Elasticsearch 7.10 keeps its REST API; only the SQL plugin answers on a path of its own.
export const opensearchDriver: SearchDriverDescriptor = {
  dataModel: 'search',
  id: 'opensearch',
  label: 'OpenSearch',
  monogram: 'Os',
  note: () => l10n.t('Indexes, Query DSL and SQL'),
  category: 'search',
  defaultPort: 9200,
  connectionSchemes: ['opensearch'],
  capabilities: { rowEditing: true, structureEditing: false, clientCertificates: true },
  authentication: 'optional',
  docker: {
    // "opensearch-dashboards" is the web interface, not the server, so the image name must end right after "opensearch".
    imagePatterns: [/(^|\/)opensearch(:|$)/i],
    resolveCredentials: resolveOpenSearchCredentials,
  },
};
