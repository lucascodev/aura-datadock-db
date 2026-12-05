import type { ConnectionInput } from '../../../../application/connections/model/ConnectionInput';
import type { TextFieldName } from '../model/TextFieldName';

// The file of a file database is kept, and validated, as its database name.
export function toInputField(name: TextFieldName): keyof ConnectionInput {
  return name === 'databaseFile' ? 'database' : name;
}
