import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import type { AiRequest } from '../ports/AiProvider';
import { buildTextToMongoshPrompt } from './buildTextToMongoshPrompt';
import { buildTextToSqlPrompt } from './buildTextToSqlPrompt';

export function buildQueryPrompt(kind: DriverId, schema: string, question: string): Omit<AiRequest, 'signal'> {
  return getDriver(kind).dataModel === 'document' ? buildTextToMongoshPrompt(schema, question) : buildTextToSqlPrompt(kind, schema, question);
}
