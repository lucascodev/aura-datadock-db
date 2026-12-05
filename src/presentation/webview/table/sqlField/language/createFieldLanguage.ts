import { javascript } from '@codemirror/lang-javascript';
import type { LanguageSupport } from '@codemirror/language';
import type { DriverId } from '../../../../../domain/driver/model/DriverId';
import { describeDataModel } from '../../../../../drivers/dataModel/traits/describeDataModel';
import { createSqlLanguage } from './createSqlLanguage';

// Collections are filtered and queried in mongosh, which reads like JavaScript.
export function createFieldLanguage(kind: DriverId): LanguageSupport {
  return describeDataModel(kind).filterSyntax === 'document' ? javascript() : createSqlLanguage(kind);
}
