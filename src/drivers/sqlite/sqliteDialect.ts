import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { BLOB_TYPE } from '../standard/blobType';

export const sqliteDialect: SqlDialect = {
  identifierQuote: '"',
  plainIdentifier: /^[A-Za-z_][\w$]*$/,
  hasHashComments: false,
  hasConditionalComments: false,
  hasDollarQuotes: false,
  hasBracketIdentifiers: true,
  batchSeparator: undefined,
  backslashEscapes: 'none',
  // These read or write files on the machine that runs the extension.
  serverSideFunctions: ['load_extension', 'readfile', 'writefile', 'edit'],
  writeKeywords: ['attach', 'detach', 'vacuum', 'reindex'],
  stringLiteralEscapesBackslash: false,
  unicodeStringPrefix: '',
  assistantName: 'SQLite',
  commonTypes: ['TEXT', 'INTEGER', 'REAL', 'NUMERIC', 'BLOB', 'BOOLEAN', 'DATE', 'DATETIME'],
  autoIncrementPrimaryKey: 'INTEGER PRIMARY KEY AUTOINCREMENT',
  insertAllDefaults: 'DEFAULT VALUES',
  caseInsensitiveLike: 'LIKE',
  likeEscape: " ESCAPE '\\'",
  placeholder: (position) => `?${position}`,
  booleanLiteral: (value) => (value ? '1' : '0'),
  binaryLiteral: (hex) => `X'${hex}'`,
  castToText: (column) => `CAST(${column} AS TEXT)`,
  isBinaryType: (dataType) => BLOB_TYPE.test(dataType),
  pageClause: (limit, offset) => ` LIMIT ${limit} OFFSET ${offset}`,
  explain: (statement) => `EXPLAIN QUERY PLAN ${statement}`,
  renameTable: (table, _namespace, newName) => `ALTER TABLE ${table} RENAME TO ${newName}`,
  renameColumn: (table, column, newName) => `ALTER TABLE ${table} RENAME COLUMN ${column} TO ${newName}`,
  addColumn: (table, column, definition) => `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`,
  // SQLite has no TRUNCATE; a DELETE without WHERE empties the table just as fast.
  truncateTable: (table) => `DELETE FROM ${table}`,
};
