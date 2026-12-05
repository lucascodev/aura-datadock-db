import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { standardStatementRules } from '../standard/standardStatementRules';

export const clickhouseDialect: SqlDialect = {
  ...standardStatementRules,
  identifierQuote: '"',
  plainIdentifier: /^[A-Za-z_][A-Za-z0-9_]*$/,
  hasHashComments: false,
  hasConditionalComments: false,
  hasDollarQuotes: false,
  hasBracketIdentifiers: false,
  batchSeparator: undefined,
  backslashEscapes: 'all-strings',
  // Table functions that read files, URLs or other servers from the machine that runs ClickHouse.
  serverSideFunctions: ['file', 'url', 's3', 's3cluster', 'hdfs', 'remote', 'remotesecure', 'executable', 'jdbc', 'odbc', 'azureblobstorage', 'gcs'],
  writeKeywords: ['optimize', 'kill', 'exchange'],
  stringLiteralEscapesBackslash: true,
  unicodeStringPrefix: '',
  assistantName: 'ClickHouse',
  commonTypes: ['String', 'UInt64', 'Int64', 'Int32', 'Float64', 'Decimal(18, 2)', 'Bool', 'Date', 'DateTime', 'DateTime64(3)', 'UUID', 'LowCardinality(String)', 'Array(String)'],
  // ClickHouse has no auto-increment: the sorting key orders the rows, and generateSerialID or a UUID fills a key.
  autoIncrementPrimaryKey: 'UInt64',
  insertAllDefaults: 'VALUES ()',
  caseInsensitiveLike: 'ILIKE',
  // A backslash already escapes % and _ in ClickHouse patterns.
  likeEscape: '',
  // A parameter has the type written in it, so a filter value is cast to the type of its column.
  isStrictlyTyped: true,
  placeholder: (position) => `{p${position}:Nullable(String)}`,
  booleanLiteral: (value) => (value ? 'true' : 'false'),
  binaryLiteral: (hex) => `unhex('${hex}')`,
  castToText: (column) => `toString(${column})`,
  isBinaryType: () => false,
  renameTable: (table, namespace, newName) => `RENAME TABLE ${table} TO ${namespace}.${newName}`,
};
