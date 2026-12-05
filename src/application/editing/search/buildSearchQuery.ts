import type { JsonValue } from '../../../domain/database/model/JsonValue';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { TableColumn } from '../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TableFilter, TableRowSelection } from '../model/tableFilters';
import { UNMAPPED_FIELD_TYPE } from '../constants/unmappedFieldType';
import { toSearchValue } from './toSearchValue';

type JsonObject = { readonly [key: string]: JsonValue };

const ANALYZED_TEXT = 'text';
const WILDCARD_SPECIAL = /[*?\\]/g;

// Analyzed text is matched as a phrase; whole values are compared on the field itself or its keyword subfield.
function toCondition(column: TableColumn, filter: TableFilter): JsonObject {
  const isAnalyzed = column.dataType === ANALYZED_TEXT && !column.exactField;
  const field = column.exactField ?? column.name;
  const value = toSearchValue(filter.value, column.dataType);
  switch (filter.operator) {
    case 'equals':
    case 'notEquals':
      return isAnalyzed ? { match_phrase: { [column.name]: filter.value } } : { term: { [field]: value } };
    case 'contains':
      return column.dataType === ANALYZED_TEXT
        ? { match_phrase: { [column.name]: filter.value } }
        : { wildcard: { [field]: { value: `*${filter.value.replace(WILDCARD_SPECIAL, '\\$&')}*`, case_insensitive: true } } };
    case 'startsWith':
      return isAnalyzed ? { match_phrase_prefix: { [column.name]: filter.value } } : { prefix: { [field]: { value: filter.value, case_insensitive: true } } };
    case 'greaterThan':
      return { range: { [field]: { gt: value } } };
    case 'lessThan':
      return { range: { [field]: { lt: value } } };
    case 'isNull':
    case 'isNotNull':
      return { exists: { field: column.name } };
  }
}

function parseExpression(expression: string): JsonObject {
  const parsed: unknown = JSON.parse(expression);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(l10n.t('The filter of an index is a query of the Query DSL, such as {"match": {"status": "paid"}}.'));
  }
  return parsed as JsonObject;
}

// The filters of the screen and the query typed by hand, all as filters of one bool query, so none changes the score.
export function buildSearchQuery(table: TableDefinition, selection: TableRowSelection): JsonObject {
  const filter: JsonObject[] = [];
  const mustNot: JsonObject[] = [];
  const expression = selection.whereExpression?.trim();
  if (expression) {
    filter.push(parseExpression(expression));
  }
  for (const entry of selection.filters) {
    const column = table.columns.find((candidate) => candidate.name === entry.column) ?? { name: entry.column, dataType: UNMAPPED_FIELD_TYPE, nullable: true, isPrimaryKey: false };
    const negated = entry.operator === 'notEquals' || entry.operator === 'isNull';
    (negated ? mustNot : filter).push(toCondition(column, entry));
  }
  if (filter.length === 0 && mustNot.length === 0) {
    return { match_all: {} };
  }
  return { bool: { ...(filter.length > 0 ? { filter } : {}), ...(mustNot.length > 0 ? { must_not: mustNot } : {}) } };
}
