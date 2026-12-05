import type { DocumentCommand } from '../../../domain/database/model/DocumentCommand';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import { renderDocumentCommand } from './renderDocumentCommand';

// The command travels as JSON in the text of the statement; values are already inside it, so there are no parameters.
export function toDocumentStatement(command: DocumentCommand, expectedRows?: number): ParameterizedStatement {
  return { sql: JSON.stringify(command), params: [], preview: renderDocumentCommand(command), expectedRows };
}
