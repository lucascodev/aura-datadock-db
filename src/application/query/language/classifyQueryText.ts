import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { classifyQuery } from '../analysis/classification/classifyQuery';
import type { QueryClassification } from '../model/QueryClassification';
import { classifyMongosh } from '../mongosh/classification/classifyMongosh';

// SQL is read from its keywords; mongosh from the operation the parser recognizes.
export function classifyQueryText(text: string, kind?: DriverId): QueryClassification {
  return kind && getDriver(kind).dataModel === 'document' ? classifyMongosh(text) : classifyQuery(text, kind);
}
