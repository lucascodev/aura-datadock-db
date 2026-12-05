import type { DataModelTraits } from '../model/DataModelTraits';
import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../catalog/getDriver';

const RELATIONAL: DataModelTraits = { editorLanguageId: 'sql', lineComment: '--', filterSyntax: 'sql', containerKind: 'table' };
const DOCUMENT: DataModelTraits = { editorLanguageId: 'javascript', lineComment: '//', filterSyntax: 'document', containerKind: 'collection' };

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
  }
}
