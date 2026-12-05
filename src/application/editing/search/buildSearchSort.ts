import type { JsonValue } from '../../../domain/database/model/JsonValue';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TableRowSelection } from '../model/tableFilters';

// Analyzed text cannot be sorted, so a text field sorts by its keyword subfield when it has one.
export function buildSearchSort(table: TableDefinition, selection: TableRowSelection): JsonValue[] | undefined {
  if (!selection.sort) {
    return undefined;
  }
  const { column, isDescending } = selection.sort;
  const field = table.columns.find((candidate) => candidate.name === column)?.exactField ?? column;
  return [{ [field]: { order: isDescending ? 'desc' : 'asc' } }];
}
