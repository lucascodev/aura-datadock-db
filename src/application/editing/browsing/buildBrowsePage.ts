import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { buildDocumentPageQuery } from '../documents/buildDocumentPageQuery';
import type { TablePageRequest } from '../model/tableFilters';
import type { TablePageQuery } from '../model/TablePageQuery';
import { buildTablePageQuery } from '../tableQuery/buildTablePageQuery';

// A page of a table in SQL, or of a collection as a find command, depending on how the database stores data.
export function buildBrowsePage(table: TableDefinition, kind: DriverId, request: TablePageRequest): TablePageQuery {
  return getDriver(kind).dataModel === 'document' ? buildDocumentPageQuery(table, request) : buildTablePageQuery(table, kind, request);
}
