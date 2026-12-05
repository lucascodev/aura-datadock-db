import type { KeyValueCommand } from '../../../domain/database/keys/model/KeyValueCommand';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import { renderKeyCommand } from './renderKeyCommand';

// The command travels as JSON in the text of the statement; values are already inside it, so there are no parameters.
export function toKeyStatement(command: KeyValueCommand, expectedRows?: number): ParameterizedStatement {
  return { sql: JSON.stringify(command), params: [], preview: renderKeyCommand(command), expectedRows };
}
