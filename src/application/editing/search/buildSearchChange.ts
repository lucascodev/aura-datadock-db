import { DOCUMENT_ID_FIELD } from '../../../domain/database/constants/documentIdField';
import type { JsonValue } from '../../../domain/database/model/JsonValue';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { SINGLE_ROW } from '../constants/singleRow';
import { UNMAPPED_FIELD_TYPE } from '../constants/unmappedFieldType';
import type { CellValues, RowChange } from '../model/RowChange';
import { searchPath } from './searchPath';
import { toSearchStatement } from './toSearchStatement';
import { toSearchValue } from './toSearchValue';

// The change is visible to the next search as soon as the request returns.
const REFRESH = '?refresh=wait_for';

function toFields(table: TableDefinition, values: CellValues): { readonly [key: string]: JsonValue } {
  const typeOf = (name: string): string => table.columns.find((column) => column.name === name)?.dataType ?? UNMAPPED_FIELD_TYPE;
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value === null ? null : toSearchValue(value, typeOf(name))]));
}

// Every change touches one document by its _id. _create refuses an _id that exists, and _update and DELETE find
// nothing when the document is gone, so the save stops instead of overwriting or recreating it.
export function buildSearchChange(table: TableDefinition, change: RowChange): ParameterizedStatement {
  const index = table.name;
  switch (change.type) {
    case 'insert': {
      const { [DOCUMENT_ID_FIELD]: id, ...values } = change.values;
      return id
        ? toSearchStatement('PUT', `${searchPath(index, '_create', id)}${REFRESH}`, toFields(table, values), SINGLE_ROW)
        : toSearchStatement('POST', `${searchPath(index, '_doc')}${REFRESH}`, toFields(table, values), SINGLE_ROW);
    }
    case 'update':
      return toSearchStatement('POST', `${searchPath(index, '_update', String(change.key[DOCUMENT_ID_FIELD]))}${REFRESH}`, { doc: toFields(table, change.values) }, SINGLE_ROW);
    case 'delete':
      return toSearchStatement('DELETE', `${searchPath(index, '_doc', String(change.key[DOCUMENT_ID_FIELD]))}${REFRESH}`, undefined, SINGLE_ROW);
  }
}
