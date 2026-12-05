import type { StatementRules } from '../../domain/dialect/model/StatementRules';

type StandardStatements = Pick<StatementRules, 'pageClause' | 'explain' | 'addColumn' | 'renameColumn' | 'truncateTable'>;

export const standardStatementRules: StandardStatements = {
  pageClause: (limit, offset) => ` LIMIT ${limit} OFFSET ${offset}`,
  explain: (statement) => `EXPLAIN ${statement}`,
  addColumn: (table, column, definition) => `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`,
  renameColumn: (table, column, newName) => `ALTER TABLE ${table} RENAME COLUMN ${column} TO ${newName}`,
  truncateTable: (table) => `TRUNCATE TABLE ${table}`,
};
