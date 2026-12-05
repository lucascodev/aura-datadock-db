import type { JsonValue } from '../../../domain/database/model/JsonValue';
import { INTEGER_TEXT, NUMBER_TEXT } from '../constants/numericText';
import { parseJsonOrText } from '../values/parseJsonOrText';

const OBJECT_ID = /^[0-9a-f]{24}$/i;

// The grid holds every value as text. It goes back to the type the sampled column has, written in Extended JSON,
// so a filter on _id matches an ObjectId and not a string that looks like one.
export function toDocumentValue(text: string, dataType: string): JsonValue {
  switch (dataType) {
    case 'objectId':
      return OBJECT_ID.test(text) ? { $oid: text } : text;
    case 'int':
    case 'double':
      return NUMBER_TEXT.test(text) ? Number(text) : text;
    case 'long':
      // MongoDB compares numbers across types, so a long filter also matches values stored as int or double.
      return INTEGER_TEXT.test(text) ? { $numberLong: text } : text;
    case 'decimal':
      return NUMBER_TEXT.test(text) ? { $numberDecimal: text } : text;
    case 'bool':
      return text === 'true' || text === 'false' ? text === 'true' : text;
    case 'date':
      return Number.isNaN(Date.parse(text)) ? text : { $date: new Date(text).toISOString() };
    case 'object':
    case 'array':
    case 'mixed':
      return parseJsonOrText(text);
    default:
      return text;
  }
}
