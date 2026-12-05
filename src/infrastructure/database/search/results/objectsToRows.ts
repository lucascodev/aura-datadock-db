import type { SearchRows } from '../model/SearchRows';
import { toCellValue } from './toCellValue';

// One row per object and one column per key, in the order the keys first appear, as _cat with format=json and
// the acknowledgements of the API give them.
export function objectsToRows(objects: readonly unknown[]): SearchRows {
  const records = objects.map((object) => (typeof object === 'object' && object !== null && !Array.isArray(object) ? (object as Record<string, unknown>) : { value: object }));
  const columns = [...new Set(records.flatMap((record) => Object.keys(record)))];
  return { columns, rows: records.map((record) => columns.map((column) => toCellValue(record[column]))) };
}
