import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { getDataModelRules } from '../../dataModels/registry/getDataModelRules';
import type { TableRowSelection } from '../model/tableFilters';

// Every row of a selection, for exports: SQL for tables, a find command for collections.
export function buildBrowseSelect(table: TableDefinition, kind: DriverId, selection: TableRowSelection): ParameterizedStatement {
  return getDataModelRules(kind).buildBrowseSelect(table, kind, selection);
}
