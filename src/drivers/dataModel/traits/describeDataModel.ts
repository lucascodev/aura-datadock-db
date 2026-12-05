import type { DataModelTraits } from '../model/DataModelTraits';
import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../catalog/getDriver';
import { REDIS_LANGUAGE_ID } from '../constants/redisLanguageId';
import { SEARCH_CONSOLE_LANGUAGE_ID } from '../constants/searchConsoleLanguageId';

const RELATIONAL: DataModelTraits = { editorLanguageId: 'sql', lineComment: '--', statementTerminator: ';', filterSyntax: 'sql', containerKind: 'table' };
const DOCUMENT: DataModelTraits = { editorLanguageId: 'javascript', lineComment: '//', statementTerminator: ';', filterSyntax: 'document', containerKind: 'collection' };
const SEARCH: DataModelTraits = { editorLanguageId: SEARCH_CONSOLE_LANGUAGE_ID, lineComment: '#', statementTerminator: '', filterSyntax: 'document', containerKind: 'index' };
const KEY_VALUE: DataModelTraits = { editorLanguageId: REDIS_LANGUAGE_ID, lineComment: '#', statementTerminator: '', filterSyntax: 'pattern', containerKind: 'keys' };

// Without a driver, as for a SQL file not bound to any connection, the database is taken as relational.
export function describeDataModel(kind?: DriverId): DataModelTraits {
  if (!kind) {
    return RELATIONAL;
  }
  const { dataModel } = getDriver(kind);
  switch (dataModel) {
    case 'relational':
      return RELATIONAL;
    case 'document':
      return DOCUMENT;
    case 'search':
      return SEARCH;
    case 'keyValue':
      return KEY_VALUE;
  }
}
