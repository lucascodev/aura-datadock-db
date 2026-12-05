import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDataModelRules } from '../../dataModels/registry/getDataModelRules';
import type { AiRequest } from '../ports/AiProvider';

export function buildQueryPrompt(kind: DriverId, schema: string, question: string): Omit<AiRequest, 'signal'> {
  return getDataModelRules(kind).buildPrompt(kind, schema, question);
}
