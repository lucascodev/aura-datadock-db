import { ClickHouseQueryError } from '../errors/ClickHouseQueryError';

const CODE_PREFIX = /^Code: \d+\. DB::Exception: /;
// The version may carry a note of its own, as in "(version 25.8.11.66 (official build))".
const VERSION_SUFFIX = /\s*\(version [^()]*(?:\([^()]*\))?\)\s*$/;
const SYNTAX_POSITION = /failed at position (\d+)/;

// ClickHouse answers an error as text, "Code: 62. DB::Exception: Syntax error: failed at position 8 … (version 25.8)".
export function toClickHouseError(text: string): ClickHouseQueryError {
  const message = text.trim().replace(CODE_PREFIX, '').replace(VERSION_SUFFIX, '');
  const position = SYNTAX_POSITION.exec(message)?.[1];
  return new ClickHouseQueryError(message, position ? Number(position) : undefined);
}
