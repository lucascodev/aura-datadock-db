import { javascript } from '@codemirror/lang-javascript';
import type { Extension } from '@codemirror/state';
import type { DriverId } from '../../../../../domain/driver/model/DriverId';
import { describeDataModel } from '../../../../../drivers/dataModel/traits/describeDataModel';
import { createSqlLanguage } from './createSqlLanguage';

// Collections and indexes are filtered with JSON, which JavaScript highlights; a pattern of key names is plain text.
export function createFieldLanguage(kind: DriverId): Extension {
  const { filterSyntax } = describeDataModel(kind);
  if (filterSyntax === 'pattern') {
    return [];
  }
  return filterSyntax === 'document' ? javascript() : createSqlLanguage(kind);
}
