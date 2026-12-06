import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { standardStatementRules } from '../standard/standardStatementRules';

const BINARY_TYPE = /^(var)?binary\b/i;

// Snowflake SQL: names fold to upper case unless quoted, strings take backslash escapes and $$ quotes, and comments
// start with --, // or /*.
export const snowflakeDialect: SqlDialect = {
  ...standardStatementRules,
  identifierQuote: '"',
  plainIdentifier: /^[A-Z_][A-Z0-9_$]*$/,
  hasHashComments: false,
  hasDoubleSlashComments: true,
  hasConditionalComments: false,
  hasDollarQuotes: true,
  hasBracketIdentifiers: false,
  batchSeparator: undefined,
  backslashEscapes: 'all-strings',
  // SYSTEM$ functions manage the account, from clustering to tasks and stages.
  serverSideFunctions: ['system\$\w+'],
  // CALL runs a procedure, EXECUTE runs a script or a task, UNDROP brings back what was dropped, PUT and REMOVE
  // change the files of a stage, and GRANT and REVOKE change who can do what.
  writeKeywords: ['call', 'execute', 'undrop', 'put', 'remove', 'grant', 'revoke'],
  stringLiteralEscapesBackslash: true,
  unicodeStringPrefix: '',
  assistantName: 'Snowflake SQL',
  commonTypes: ['VARCHAR', 'NUMBER(38, 0)', 'NUMBER(10, 2)', 'FLOAT', 'BOOLEAN', 'DATE', 'TIMESTAMP_NTZ', 'TIMESTAMP_TZ', 'VARIANT', 'OBJECT', 'ARRAY', 'BINARY'],
  autoIncrementPrimaryKey: 'NUMBER IDENTITY PRIMARY KEY',
  insertAllDefaults: 'VALUES (DEFAULT)',
  caseInsensitiveLike: 'ILIKE',
  // Snowflake has no default escape for LIKE, and a backslash is written doubled inside a string.
  likeEscape: " ESCAPE '\\'",
  placeholder: () => '?',
  booleanLiteral: (value) => (value ? 'TRUE' : 'FALSE'),
  binaryLiteral: (hex) => `TO_BINARY('${hex}', 'HEX')`,
  castToText: (column) => `TO_VARCHAR(${column})`,
  isBinaryType: (dataType) => BINARY_TYPE.test(dataType),
  // The tabular plan gives each step an id and the id of its parent, which the plan view draws as a tree.
  explain: (statement) => `EXPLAIN USING TABULAR ${statement}`,
  renameTable: (table, _namespace, newName) => `ALTER TABLE ${table} RENAME TO ${newName}`,
};
