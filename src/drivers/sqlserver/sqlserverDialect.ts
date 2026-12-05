import type { SqlDialect } from '../../domain/dialect/model/SqlDialect';
import { toSqlServerString } from './toSqlServerString';
import { unquoteSqlServerName } from './unquoteSqlServerName';

const BINARY_TYPE = /^(var)?binary\b|^image$|^timestamp$|^rowversion$/i;

export const sqlserverDialect: SqlDialect = {
  identifierQuote: '"',
  plainIdentifier: /^[A-Za-z_][\w@$#]*$/,
  hasHashComments: false,
  hasConditionalComments: false,
  hasDollarQuotes: false,
  hasBracketIdentifiers: true,
  batchSeparator: 'GO',
  backslashEscapes: 'none',
  serverSideFunctions: ['openrowset', 'opendatasource', 'openquery'],
  // T-SQL runs statements one after another even without a semicolon, so these count wherever they appear.
  writeKeywords: ['exec', 'execute', 'dbcc', 'backup', 'restore', 'kill', 'grant', 'revoke', 'deny', 'bulk', 'reconfigure', 'shutdown', 'enable', 'disable'],
  stringLiteralEscapesBackslash: false,
  unicodeStringPrefix: 'N',
  assistantName: 'SQL Server (T-SQL)',
  commonTypes: ['nvarchar(255)', 'nvarchar(max)', 'int', 'bigint', 'decimal(10, 2)', 'bit', 'date', 'datetime2', 'uniqueidentifier', 'varbinary(max)'],
  autoIncrementPrimaryKey: 'bigint IDENTITY(1,1) PRIMARY KEY',
  insertAllDefaults: 'DEFAULT VALUES',
  caseInsensitiveLike: 'LIKE',
  // T-SQL has no default escape character in LIKE.
  likeEscape: " ESCAPE '\\'",
  placeholder: (position) => `@p${position}`,
  booleanLiteral: (value) => (value ? '1' : '0'),
  binaryLiteral: (hex) => `0x${hex}`,
  castToText: (column) => `CAST(${column} AS NVARCHAR(MAX))`,
  isBinaryType: (dataType) => BINARY_TYPE.test(dataType),
  // OFFSET ... FETCH only works after an ORDER BY.
  pageClause: (limit, offset, isOrdered) => `${isOrdered ? '' : ' ORDER BY (SELECT NULL)'} OFFSET ${offset} ROWS FETCH NEXT ${limit} ROWS ONLY`,
  explain: () => undefined,
  renameTable: (table, _namespace, newName) => `EXEC sp_rename ${toSqlServerString(table)}, ${toSqlServerString(unquoteSqlServerName(newName))}`,
  renameColumn: (table, column, newName) =>
    `EXEC sp_rename ${toSqlServerString(`${table}.${column}`)}, ${toSqlServerString(unquoteSqlServerName(newName))}, 'COLUMN'`,
  addColumn: (table, column, definition) => `ALTER TABLE ${table} ADD ${column} ${definition}`,
  truncateTable: (table) => `TRUNCATE TABLE ${table}`,
};
