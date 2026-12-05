export interface StatementRules {
  readonly autoIncrementPrimaryKey: string;
  readonly insertAllDefaults: string;
  pageClause(limit: number, offset: number, isOrdered: boolean): string;
  /** Returns undefined when the database cannot show a plan as a query result. */
  explain(statement: string): string | undefined;
  renameTable(table: string, namespace: string, newName: string): string;
  addColumn(table: string, column: string, definition: string): string;
  renameColumn(table: string, column: string, newName: string): string;
  truncateTable(table: string): string;
}
