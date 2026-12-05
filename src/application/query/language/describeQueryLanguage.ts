import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';

interface QueryLanguage {
  /** The language of the editor that opens queries of the database. */
  readonly editorLanguageId: 'sql' | 'javascript';
  readonly lineComment: string;
}

const SQL: QueryLanguage = { editorLanguageId: 'sql', lineComment: '--' };
const MONGOSH: QueryLanguage = { editorLanguageId: 'javascript', lineComment: '//' };

export function describeQueryLanguage(kind?: DriverId): QueryLanguage {
  return kind && getDriver(kind).dataModel === 'document' ? MONGOSH : SQL;
}
