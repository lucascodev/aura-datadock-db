interface TrinoColumn {
  readonly name: string;
  readonly type: string;
}

interface TrinoErrorLocation {
  readonly lineNumber: number;
  readonly columnNumber: number;
}

export interface TrinoError {
  readonly message: string;
  readonly errorName?: string;
  readonly errorLocation?: TrinoErrorLocation;
}

/** One answer of the statement protocol: POST /v1/statement, then GET each nextUri until there is none. */
export interface TrinoQueryResults {
  readonly id: string;
  readonly nextUri?: string;
  readonly columns?: readonly TrinoColumn[];
  readonly data?: readonly (readonly unknown[])[];
  readonly error?: TrinoError;
  readonly updateType?: string;
  readonly updateCount?: number;
}
