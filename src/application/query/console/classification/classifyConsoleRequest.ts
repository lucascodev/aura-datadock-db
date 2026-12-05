import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { RiskVerdict } from '../../model/RiskVerdict';
import { DELETE_BY_QUERY, DOCUMENT_PATH, READ_ENDPOINT } from '../constants/consoleEndpoints';

const READ_METHODS = new Set<SearchRequest['method']>(['GET', 'HEAD']);

// The risk comes from the method and the endpoint, as the REST API defines them, not from the body.
export function classifyConsoleRequest(request: SearchRequest): RiskVerdict {
  const path = request.path.split('?')[0];
  if (READ_METHODS.has(request.method) || (request.method === 'POST' && READ_ENDPOINT.test(path))) {
    return { risk: 'read' };
  }
  if (request.method === 'DELETE' && !DOCUMENT_PATH.test(path)) {
    return { risk: 'destructive', reason: l10n.t('DELETE {0} removes it from the cluster', path) };
  }
  if (DELETE_BY_QUERY.test(path)) {
    return { risk: 'destructive', reason: l10n.t('_delete_by_query removes every document its query matches') };
  }
  return { risk: 'write' };
}
