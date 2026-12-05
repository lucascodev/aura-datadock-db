import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDataModelRules } from '../../dataModels/registry/getDataModelRules';
import type { SqlStatement } from '../model/SqlStatement';

// The statements of an editor, split by the rules of the language of its database.
export function scanQueryStatements(text: string, kind?: DriverId): SqlStatement[] {
  return getDataModelRules(kind).scanStatements(text, kind);
}
