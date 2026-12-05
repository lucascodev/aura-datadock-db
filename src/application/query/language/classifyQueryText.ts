import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDataModelRules } from '../../dataModels/registry/getDataModelRules';
import type { QueryClassification } from '../model/QueryClassification';

// SQL is read from its keywords; mongosh from the operation the parser recognizes.
export function classifyQueryText(text: string, kind?: DriverId): QueryClassification {
  return getDataModelRules(kind).classify(text, kind);
}
