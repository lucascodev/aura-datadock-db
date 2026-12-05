import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { TableColumn } from '../../../domain/schema/model/TableColumn';
import { getDataModelRules } from '../../dataModels/registry/getDataModelRules';

export function isColumnEditable(column: TableColumn, kind: DriverId): boolean {
  return getDataModelRules(kind).isColumnEditable(column, kind);
}
