import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { BLOB_TYPE } from '../standard/blobType';

// CQL reads like SQL but has no joins, no OFFSET and orders rows only within one partition, by its clustering key.
export const cqlDialect: SqlDialect = {
  identifierQuote: '"',
  plainIdentifier: /^[a-z][a-z0-9_]*$/,
  hasHashComments: false,
  hasConditionalComments: false,
  hasDollarQuotes: true,
  hasBracketIdentifiers: false,
  batchSeparator: undefined,
  backslashEscapes: 'none',
  serverSideFunctions: [],
  // A BATCH groups writes; USE changes the keyspace of every later query.
  writeKeywords: ['batch', 'use'],
  stringLiteralEscapesBackslash: false,
  unicodeStringPrefix: '',
  assistantName: 'CQL (Apache Cassandra Query Language)',
  commonTypes: ['text', 'int', 'bigint', 'double', 'decimal', 'boolean', 'uuid', 'timeuuid', 'timestamp', 'date', 'blob', 'list<text>', 'set<text>', 'map<text, text>'],
  autoIncrementPrimaryKey: 'uuid PRIMARY KEY',
  insertAllDefaults: 'JSON \'{}\'',
  // LIKE needs an index on the column, and CQL has no ESCAPE clause.
  caseInsensitiveLike: 'LIKE',
  likeEscape: '',
  placeholder: () => '?',
  booleanLiteral: (value) => (value ? 'true' : 'false'),
  binaryLiteral: (hex) => `0x${hex}`,
  castToText: (column) => column,
  isBinaryType: (dataType) => BLOB_TYPE.test(dataType),
  pageClause: (limit) => ` LIMIT ${limit}`,
  canSkipRows: false,
  canOrderRows: false,
  // A filter on a column outside the primary key scans the table, which CQL runs only when asked.
  filterSuffix: ' ALLOW FILTERING',
  explain: () => undefined,
  renameTable: (table, _namespace, newName) => `ALTER TABLE ${table} RENAME TO ${newName}`,
  addColumn: (table, column, definition) => `ALTER TABLE ${table} ADD ${column} ${definition}`,
  renameColumn: (table, column, newName) => `ALTER TABLE ${table} RENAME ${column} TO ${newName}`,
  truncateTable: (table) => `TRUNCATE TABLE ${table}`,
};
