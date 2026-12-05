import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { getDataModelRules } from '../../dataModels/registry/getDataModelRules';
import type { TablePageRequest } from '../model/tableFilters';
import type { TablePageQuery } from '../model/TablePageQuery';

// A page of a table in SQL, or of a collection as a find command, depending on how the database stores data.
export function buildBrowsePage(table: TableDefinition, kind: DriverId, request: TablePageRequest): TablePageQuery {
  return getDataModelRules(kind).buildBrowsePage(table, kind, request);
}
