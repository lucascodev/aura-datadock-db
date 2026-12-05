import type { JsonValue } from '../../../domain/database/model/JsonValue';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { TableFilter, TableRowSelection } from '../model/tableFilters';
import { toDocumentValue } from './toDocumentValue';

type JsonObject = { readonly [key: string]: JsonValue };

const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
const CASE_INSENSITIVE = 'i';

function escapeRegex(text: string): string {
  return text.replace(REGEX_SPECIAL, '\\$&');
}

function toCondition(table: TableDefinition, filter: TableFilter): JsonValue {
  const dataType = table.columns.find((column) => column.name === filter.column)?.dataType ?? 'string';
  const value = toDocumentValue(filter.value, dataType);
  switch (filter.operator) {
    case 'equals':
      return value;
    case 'notEquals':
      return { $ne: value };
    case 'greaterThan':
      return { $gt: value };
    case 'lessThan':
      return { $lt: value };
    case 'contains':
      return { $regex: escapeRegex(filter.value), $options: CASE_INSENSITIVE };
    case 'startsWith':
      return { $regex: `^${escapeRegex(filter.value)}`, $options: CASE_INSENSITIVE };
    case 'isNull':
      return null;
    case 'isNotNull':
      return { $ne: null };
  }
}

function parseExpression(expression: string): JsonObject {
  const parsed: unknown = JSON.parse(expression);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(l10n.t('The filter of a collection is a document, such as {"status": "paid"}.'));
  }
  return parsed as JsonObject;
}

// The filters of the screen, combined with $and, plus the filter document typed by hand.
export function buildDocumentFilter(table: TableDefinition, selection: TableRowSelection): JsonObject {
  const conditions: JsonObject[] = selection.filters.map((filter) => ({ [filter.column]: toCondition(table, filter) }));
  const expression = selection.whereExpression?.trim();
  if (expression) {
    conditions.unshift(parseExpression(expression));
  }
  if (conditions.length === 0) {
    return {};
  }
  return conditions.length === 1 ? conditions[0] : { $and: conditions };
}
