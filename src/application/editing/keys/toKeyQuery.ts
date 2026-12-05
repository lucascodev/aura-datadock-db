import { KEY_COLUMN, TYPE_COLUMN } from '../../../domain/database/keys/constants/keyColumns';
import type { KeyFilter } from '../../../domain/database/keys/model/KeyFilter';
import type { KeyQuery } from '../../../domain/database/keys/model/KeyQuery';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TableFilter, TableRowSelection } from '../model/tableFilters';
import { toKeyDatabase } from './toKeyDatabase';

const KEY_OPERATORS = new Set<string>(['equals', 'notEquals', 'contains', 'startsWith', 'greaterThan', 'lessThan']);
const TYPE_OPERATORS = new Set<string>(['equals', 'notEquals']);

function toKeyFilter(filter: TableFilter): KeyFilter {
  const operators = filter.column === KEY_COLUMN ? KEY_OPERATORS : filter.column === TYPE_COLUMN ? TYPE_OPERATORS : undefined;
  if (!operators?.has(filter.operator)) {
    throw new Error(l10n.t('Keys are filtered by their name, or by their type being equal or not.'));
  }
  return { column: filter.column as KeyFilter['column'], operator: filter.operator as KeyFilter['operator'], value: filter.value };
}

// The group of the table is a glob pattern; the filter bar adds a second pattern and conditions on names and types.
// Keys come in the order of their names, the only order a store of keys can give without reading every value.
export function toKeyQuery(table: TableDefinition, selection: TableRowSelection): KeyQuery {
  if (selection.sort && selection.sort.column !== KEY_COLUMN) {
    throw new Error(l10n.t('Keys are sorted by their name only.'));
  }
  return {
    database: toKeyDatabase(table.namespace),
    pattern: table.name,
    match: selection.whereExpression?.trim() || undefined,
    filters: selection.filters.map(toKeyFilter),
    isDescending: selection.sort?.isDescending ?? false,
  };
}
