import type { JsonValue } from '../../../domain/database/model/JsonValue';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { SearchRequest } from '../../../domain/database/model/SearchRequest';

const INDENT = 2;

// The request travels as console text, the same text the preview shows and the editor runs; values are already
// in the body, so there are no parameters.
export function toSearchStatement(method: SearchRequest['method'], path: string, body?: JsonValue, expectedRows?: number): ParameterizedStatement {
  const text = body === undefined ? `${method} ${path}` : `${method} ${path}\n${JSON.stringify(body, null, INDENT)}`;
  return { sql: text, params: [], preview: text, expectedRows };
}
