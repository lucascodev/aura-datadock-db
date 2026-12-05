import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { SCHEMA_EXPORT_FORMATS } from '../constants/schemaExportFormats';
import type { SchemaExportFormat } from '../model/SchemaExportFormat';

export function listSchemaExportFormats(kind: DriverId): SchemaExportFormat[] {
  const isRelational = getDriver(kind).dataModel === 'relational';
  return SCHEMA_EXPORT_FORMATS.filter((format) => isRelational || !format.isRelationalOnly);
}
