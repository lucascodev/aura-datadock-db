import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { TableRowSelection } from '../model/tableFilters';
import { toKeyQuery } from './toKeyQuery';
import { toKeyStatement } from './toKeyStatement';

// Every key that matches the selection, for exports, without paging.
export function buildKeySelect(table: TableDefinition, selection: TableRowSelection): ParameterizedStatement {
  return toKeyStatement({ op: 'scan', ...toKeyQuery(table, selection) });
}
