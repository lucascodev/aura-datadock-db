import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { standardStatementRules } from '../standard/standardStatementRules';

const BINARY_TYPE = /^bytes\b/i;

// GoogleSQL, the SQL of BigQuery: identifiers in backticks, strings in single or double quotes with backslash escapes,
// and # comments, much like MySQL.
export const googleSqlDialect: SqlDialect = {
  ...standardStatementRules,
  identifierQuote: '`',
  plainIdentifier: /^[A-Za-z_][A-Za-z0-9_]*$/,
  hasHashComments: true,
  hasConditionalComments: false,
  hasDollarQuotes: false,
  hasBracketIdentifiers: false,
  batchSeparator: undefined,
  backslashEscapes: 'all-strings',
  // EXTERNAL_QUERY reads another database through a connection of the project.
  serverSideFunctions: ['external_query'],
  // EXPORT DATA writes files to Cloud Storage; CALL runs a procedure, which may change data; LOAD DATA loads files.
  writeKeywords: ['export', 'call', 'load'],
  stringLiteralEscapesBackslash: true,
  unicodeStringPrefix: '',
  assistantName: 'BigQuery GoogleSQL',
  commonTypes: ['STRING', 'INT64', 'FLOAT64', 'NUMERIC', 'BIGNUMERIC', 'BOOL', 'DATE', 'DATETIME', 'TIMESTAMP', 'BYTES', 'JSON'],
  // BigQuery has no identity columns or enforced keys.
  autoIncrementPrimaryKey: 'INT64 NOT NULL',
  insertAllDefaults: 'DEFAULT VALUES',
  caseInsensitiveLike: 'LIKE',
  likeEscape: '',
  // INT64 = '5' is an error, so a filter value is cast to the type of its column.
  isStrictlyTyped: true,
  placeholder: () => '?',
  booleanLiteral: (value) => (value ? 'TRUE' : 'FALSE'),
  binaryLiteral: (hex) => `FROM_HEX('${hex}')`,
  castToText: (column) => `CAST(${column} AS STRING)`,
  isBinaryType: (dataType) => BINARY_TYPE.test(dataType),
  // The adapter shows the plan of a statement with a dry run, which needs the statement itself.
  explain: (statement) => statement,
  renameTable: (table, _namespace, newName) => `ALTER TABLE ${table} RENAME TO ${newName}`,
};
