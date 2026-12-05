import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { standardStatementRules } from '../standard/standardStatementRules';

const BINARY_TYPE = /^varbinary\b/i;

export const trinoDialect: SqlDialect = {
  ...standardStatementRules,
  identifierQuote: '"',
  plainIdentifier: /^[a-z_][a-z0-9_]*$/,
  hasHashComments: false,
  hasConditionalComments: false,
  hasDollarQuotes: false,
  hasBracketIdentifiers: false,
  batchSeparator: undefined,
  backslashEscapes: 'none',
  serverSideFunctions: [],
  // CALL runs connector procedures, which change data or metadata; EXECUTE runs a prepared statement of any kind.
  writeKeywords: ['call', 'execute'],
  stringLiteralEscapesBackslash: false,
  unicodeStringPrefix: '',
  assistantName: 'Trino',
  commonTypes: ['VARCHAR', 'BIGINT', 'INTEGER', 'DOUBLE', 'DECIMAL(18, 2)', 'BOOLEAN', 'DATE', 'TIMESTAMP(3)', 'VARBINARY', 'JSON'],
  // Trino has no identity columns: keys come from the data source behind the catalog.
  autoIncrementPrimaryKey: 'BIGINT NOT NULL',
  insertAllDefaults: 'DEFAULT VALUES',
  // Trino has no ILIKE, so a filter matches case as typed.
  caseInsensitiveLike: 'LIKE',
  likeEscape: " ESCAPE '\\'",
  // bigint = '5' is an error in Trino, so a filter value is cast to the type of its column.
  isStrictlyTyped: true,
  placeholder: () => '?',
  booleanLiteral: (value) => (value ? 'TRUE' : 'FALSE'),
  binaryLiteral: (hex) => `X'${hex}'`,
  castToText: (column) => `CAST(${column} AS VARCHAR)`,
  isBinaryType: (dataType) => BINARY_TYPE.test(dataType),
  // In Trino, OFFSET comes before LIMIT.
  pageClause: (limit, offset) => ` OFFSET ${offset} LIMIT ${limit}`,
  renameTable: (table, _namespace, newName) => `ALTER TABLE ${table} RENAME TO ${newName}`,
};
