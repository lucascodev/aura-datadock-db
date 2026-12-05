import type { DataModelTraits } from '../../../drivers/dataModel/model/DataModelTraits';
import type { DriverId } from '../../../domain/driver/model/DriverId';
import { describeDataModel } from '../../../drivers/dataModel/traits/describeDataModel';

export function describeQueryLanguage(kind?: DriverId): Pick<DataModelTraits, 'editorLanguageId' | 'lineComment'> {
  const { editorLanguageId, lineComment } = describeDataModel(kind);
  return { editorLanguageId, lineComment };
}
