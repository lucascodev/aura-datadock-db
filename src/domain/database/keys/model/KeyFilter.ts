/** A condition on the name or the type of a key, as the table screen sets it. */
export interface KeyFilter {
  readonly column: 'key' | 'type';
  readonly operator: 'equals' | 'notEquals' | 'contains' | 'startsWith' | 'greaterThan' | 'lessThan';
  readonly value: string;
}
