import type { ParameterColumns } from '../model/ParameterColumns';

const TABLE = /\b(?:FROM|UPDATE|INTO)\s+"((?:[^"]|"")+)"\."((?:[^"]|"")+)"/i;
const INSERT_COLUMNS = /^\s*INSERT\s+INTO\s+\S+\s*\(([^)]*)\)\s*VALUES/i;
const COMPARED_COLUMN = /"((?:[^"]|"")+)"\s*(?:=|<>|!=|>=|<=|>|<|LIKE)\s*\?/gi;

const unquote = (name: string) => name.trim().replace(/^"|"$/g, '').replace(/""/g, '"');

// The statements of the table screen name each value's column: "col" = ? in a WHERE or a SET, or the column list
// of an INSERT. Statements written by hand have no parameters, so they need none of this.
export function matchParameterColumns(cql: string): ParameterColumns | undefined {
  const table = TABLE.exec(cql);
  if (!table) {
    return undefined;
  }
  const insert = INSERT_COLUMNS.exec(cql);
  const columns = insert ? insert[1].split(',').map(unquote) : [...cql.matchAll(COMPARED_COLUMN)].map((match) => unquote(match[1]));
  return { keyspace: unquote(table[1]), table: unquote(table[2]), columns };
}
