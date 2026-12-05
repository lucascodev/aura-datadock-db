import { javascript } from '@codemirror/lang-javascript';
import type { LanguageSupport } from '@codemirror/language';
import type { DriverId } from '../../../../../domain/driver/model/DriverId';
import { getDriver } from '../../../../../drivers/catalog/getDriver';
import { createSqlLanguage } from './createSqlLanguage';

// Collections are filtered and queried in mongosh, which reads like JavaScript.
export function createFieldLanguage(kind: DriverId): LanguageSupport {
  return getDriver(kind).dataModel === 'document' ? javascript() : createSqlLanguage(kind);
}
