import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { buildDocumentSelect } from '../documents/buildDocumentSelect';
import type { TableRowSelection } from '../model/tableFilters';
import { buildTableSelect } from '../tableQuery/buildTableSelect';

// Every row of a selection, for exports: SQL for tables, a find command for collections.
export function buildBrowseSelect(table: TableDefinition, kind: DriverId, selection: TableRowSelection): ParameterizedStatement {
  return getDriver(kind).dataModel === 'document' ? buildDocumentSelect(table, selection) : buildTableSelect(table, kind, selection);
}
