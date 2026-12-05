export interface StatementRules {
  readonly autoIncrementPrimaryKey: string;
  readonly insertAllDefaults: string;
  pageClause(limit: number, offset: number, isOrdered: boolean): string;
  /** False when the query language cannot skip rows, as CQL has no OFFSET: the adapter drops them instead. */
  readonly canSkipRows?: boolean;
  /** False when rows cannot be ordered by any column, as in CQL outside one partition. */
  readonly canOrderRows?: boolean;
  /** Written at the end of a filtered query, like ALLOW FILTERING in CQL. */
  readonly filterSuffix?: string;
  /** Returns undefined when the database cannot show a plan as a query result. */
  explain(statement: string): string | undefined;
  renameTable(table: string, namespace: string, newName: string): string;
  addColumn(table: string, column: string, definition: string): string;
  renameColumn(table: string, column: string, newName: string): string;
  truncateTable(table: string): string;
}
