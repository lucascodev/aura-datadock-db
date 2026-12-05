import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { parseExactJson } from '../../http/client/parseExactJson';
import type { SearchClient } from '../client/SearchClient';
import type { SearchFlavor } from '../model/SearchFlavor';
import type { SearchRows } from '../model/SearchRows';
import { objectsToRows } from '../results/objectsToRows';

const SEARCH_OR_COUNT = /^(.*?)\/_(search|count)$/;
const TRANSLATED_PLAN_COLUMN = 'plan';
const PRETTY_INDENT = 2;

// A SQL query shows what it becomes; a search or count shows the Lucene query each index runs, from _validate.
export async function explainSearchRequest(client: SearchClient, flavor: SearchFlavor, request: SearchRequest, signal: AbortSignal): Promise<SearchRows> {
  const path = request.path.split('?')[0];
  if (path === flavor.sqlPath) {
    const plan = await client.read({ ...request, method: 'POST', path: flavor.sqlExplainPath }, signal);
    return { columns: [TRANSLATED_PLAN_COLUMN], rows: [[typeof plan === 'string' ? plan : JSON.stringify(plan, null, PRETTY_INDENT)]] };
  }
  const match = SEARCH_OR_COUNT.exec(path);
  if (!match) {
    throw new Error(l10n.t('{0} shows the plan of a _search, a _count or a SQL query.', flavor.label));
  }
  const query = (request.body ? (parseExactJson(request.body) as { query?: unknown }).query : undefined) ?? { match_all: {} };
  const reply = (await client.readJson('POST', `${match[1]}/_validate/query?explain=true`, { query }, signal)) as { explanations?: unknown[] };
  return objectsToRows(reply.explanations ?? []);
}
