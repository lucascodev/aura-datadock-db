import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { ROW_EXPORT_FORMATS } from '../constants/rowExportFormats';
import type { RowExportFormat } from '../model/RowExportFormat';

export function listRowExportFormats(kind: DriverId): RowExportFormat[] {
  const isRelational = getDriver(kind).dataModel === 'relational';
  return ROW_EXPORT_FORMATS.filter((format) => isRelational || !format.isRelationalOnly);
}
