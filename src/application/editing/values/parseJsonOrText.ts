import type { JsonValue } from '../../../domain/database/model/JsonValue';

// Embedded documents and arrays show as JSON in the grid, so the text goes back as JSON when it is one.
export function parseJsonOrText(text: string): JsonValue {
  try {
    return JSON.parse(text) as JsonValue;
  } catch {
    return text;
  }
}
