import type { JsonValue } from '../../../domain/database/model/JsonValue';
import { INTEGER_TEXT, NUMBER_TEXT } from '../constants/numericText';
import { parseJsonOrText } from '../values/parseJsonOrText';

const WHOLE_NUMBER_TYPES = new Set(['long', 'integer', 'short', 'byte', 'unsigned_long']);
const DECIMAL_TYPES = new Set(['double', 'float', 'half_float', 'scaled_float']);
const STRUCTURED_TYPES = new Set(['object', 'nested', 'flattened', 'geo_point', 'geo_shape', 'point', 'shape']);
const ARRAY_START = '[';

function toWholeNumber(text: string): JsonValue {
  if (!INTEGER_TEXT.test(text)) {
    return text;
  }
  // Numeric fields accept numbers written as strings, so a long past 2^53 keeps every digit as text.
  return Number.isSafeInteger(Number(text)) ? Number(text) : text;
}

// The grid holds every value as text. It goes back to the type of the field in the mapping; any field may hold
// several values, which the grid shows as a JSON array.
export function toSearchValue(text: string, dataType: string): JsonValue {
  if (text.startsWith(ARRAY_START) && Array.isArray(parseJsonOrText(text))) {
    return parseJsonOrText(text);
  }
  if (WHOLE_NUMBER_TYPES.has(dataType)) {
    return toWholeNumber(text);
  }
  if (DECIMAL_TYPES.has(dataType)) {
    return NUMBER_TEXT.test(text) ? Number(text) : text;
  }
  if (dataType === 'boolean') {
    return text === 'true' || text === 'false' ? text === 'true' : text;
  }
  return STRUCTURED_TYPES.has(dataType) ? parseJsonOrText(text) : text;
}
