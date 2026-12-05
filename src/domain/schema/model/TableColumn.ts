export interface TableColumn {
  readonly name: string;
  readonly dataType: string;
  readonly nullable: boolean;
  readonly isPrimaryKey: boolean;
  readonly defaultValue?: string;
  readonly generationClause?: string;
  readonly isComputed?: boolean;
  /** Where to sort and compare whole values when the column holds analyzed text, such as the keyword subfield of a
   * text field in Elasticsearch. */
  readonly exactField?: string;
}
