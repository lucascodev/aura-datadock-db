export interface QueryErrorDetails {
  readonly message: string;
  // 1-based character offset of the error in the statement, when the database reports one (PostgreSQL does).
  readonly position?: number;
  readonly hint?: string;
}
