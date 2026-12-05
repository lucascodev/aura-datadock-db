import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { standardLiteralRules } from '../standard/standardLiteralRules';
import { standardStatementRules } from '../standard/standardStatementRules';

const BINARY_TYPE = /^(blob|bytea|varbinary)\b/i;

// DuckDB follows PostgreSQL closely: double-quoted names, $1 placeholders, ILIKE and dollar-quoted strings.
export const duckdbDialect: SqlDialect = {
  ...standardLiteralRules,
  ...standardStatementRules,
  identifierQuote: '"',
  plainIdentifier: /^[a-z_][a-z0-9_$]*$/,
  hasHashComments: false,
  hasConditionalComments: false,
  hasDollarQuotes: true,
  hasBracketIdentifiers: false,
  batchSeparator: undefined,
  backslashEscapes: 'escape-strings-only',
  // These read files or URLs from the machine, or reach other databases.
  serverSideFunctions: ['read_csv', 'read_csv_auto', 'read_parquet', 'parquet_scan', 'read_json', 'read_json_auto', 'read_ndjson', 'read_text', 'read_blob', 'glob', 'sqlite_scan', 'postgres_scan', 'mysql_scan'],
  // COPY and EXPORT write files, ATTACH opens other databases and INSTALL fetches extensions.
  writeKeywords: ['copy', 'export', 'import', 'attach', 'detach', 'install', 'checkpoint', 'vacuum'],
  stringLiteralEscapesBackslash: false,
  assistantName: 'DuckDB',
  commonTypes: ['VARCHAR', 'BIGINT', 'INTEGER', 'DOUBLE', 'DECIMAL(18, 2)', 'BOOLEAN', 'DATE', 'TIMESTAMP', 'UUID', 'JSON', 'BLOB'],
  autoIncrementPrimaryKey: 'BIGINT PRIMARY KEY',
  insertAllDefaults: 'DEFAULT VALUES',
  caseInsensitiveLike: 'ILIKE',
  likeEscape: " ESCAPE '\\'",
  // DuckDB casts text to another type only when asked, so a filter value is cast to the type of its column.
  isStrictlyTyped: true,
  placeholder: (position) => `$${position}`,
  binaryLiteral: (hex) => `unhex('${hex}')`,
  castToText: (column) => `CAST(${column} AS VARCHAR)`,
  isBinaryType: (dataType) => BINARY_TYPE.test(dataType),
  renameTable: (table, _namespace, newName) => `ALTER TABLE ${table} RENAME TO ${newName}`,
};
