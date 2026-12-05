import type { JsonValue } from '../../../domain/database/model/JsonValue';

const INTEGER = /^-?\d+$/;
const NUMBER = /^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i;
const OBJECT_ID = /^[0-9a-f]{24}$/i;

// Embedded documents and arrays show as JSON in the grid, so the text goes back as JSON when it is one.
function parseJson(text: string): JsonValue {
  try {
    return JSON.parse(text) as JsonValue;
  } catch {
    return text;
  }
}

// The grid holds every value as text. It goes back to the type the sampled column has, written in Extended JSON,
// so a filter on _id matches an ObjectId and not a string that looks like one.
export function toDocumentValue(text: string, dataType: string): JsonValue {
  switch (dataType) {
    case 'objectId':
      return OBJECT_ID.test(text) ? { $oid: text } : text;
    case 'int':
    case 'double':
      return NUMBER.test(text) ? Number(text) : text;
    case 'long':
      // MongoDB compares numbers across types, so a long filter also matches values stored as int or double.
      return INTEGER.test(text) ? { $numberLong: text } : text;
    case 'decimal':
      return NUMBER.test(text) ? { $numberDecimal: text } : text;
    case 'bool':
      return text === 'true' || text === 'false' ? text === 'true' : text;
    case 'date':
      return Number.isNaN(Date.parse(text)) ? text : { $date: new Date(text).toISOString() };
    case 'object':
    case 'array':
    case 'mixed':
      return parseJson(text);
    default:
      return text;
  }
}
