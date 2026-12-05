// What a way of storing data means for the screens, as plain data so the webviews can read it without the
// query and editing code.
export interface DataModelTraits {
  /** The language of the editor that opens queries of the database. */
  readonly editorLanguageId: string;
  readonly lineComment: string;
  /** Ends each statement of a preview; console requests have none. */
  readonly statementTerminator: string;
  /** How the table screen filters: a SQL condition, a JSON document such as a MongoDB filter or a Query DSL query, or a
   * glob pattern of key names. */
  readonly filterSyntax: 'sql' | 'document' | 'pattern';
  /** What the screens call a table of this database. */
  readonly containerKind: 'table' | 'collection' | 'index' | 'keys';
}
