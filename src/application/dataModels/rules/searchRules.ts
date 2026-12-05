import { DOCUMENT_ID_FIELD } from '../../../domain/database/constants/documentIdField';
import { buildTextToConsolePrompt } from '../../ai/prompts/buildTextToConsolePrompt';
import { buildSearchChange } from '../../editing/search/buildSearchChange';
import { buildSearchPageQuery } from '../../editing/search/buildSearchPageQuery';
import { buildSearchSelect } from '../../editing/search/buildSearchSelect';
import { classifyConsole } from '../../query/console/classification/classifyConsole';
import { scanConsoleRequests } from '../../query/console/statements/scanConsoleRequests';
import type { DataModelRules } from '../model/DataModelRules';

// Indexes are queried with console requests, and the table screen sends the same requests: _search, _count,
// _create, _update and DELETE. A document keeps its _id for life.
export function searchRules(): DataModelRules {
  return {
    scanStatements: (text) => scanConsoleRequests(text),
    classify: (text) => classifyConsole(text),
    buildPrompt: (_kind, schema, question) => buildTextToConsolePrompt(schema, question),
    buildBrowsePage: (table, _kind, request) => buildSearchPageQuery(table, request),
    buildBrowseSelect: (table, _kind, selection) => buildSearchSelect(table, selection),
    buildChange: (table, _kind, change) => buildSearchChange(table, change),
    isColumnEditable: (column) => column.name !== DOCUMENT_ID_FIELD,
  };
}
