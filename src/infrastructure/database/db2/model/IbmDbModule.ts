/** One column of a result as ibm_db describes it, in the names of the ODBC descriptor fields. */
export interface IbmDbColumn {
  readonly SQL_DESC_NAME: string;
  readonly SQL_DESC_TYPE_NAME: string;
  readonly SQL_DESC_PRECISION: number;
  readonly SQL_DESC_SCALE: number;
}

/** A cursor over the rows of a statement; rows are asked for in batches, as arrays in the order of the columns. */
export interface IbmDbResult {
  fetchN(count: number, option: { readonly fetchMode: number }): Promise<unknown[][]>;
  getColumnMetadataSync(): IbmDbColumn[];
  closeSync(): void;
}

/** A prepared statement: a query gives a cursor, any other statement the number of rows it changed. */
export interface IbmDbStatement {
  execute(params: readonly unknown[]): Promise<IbmDbResult>;
  executeNonQuery(params: readonly unknown[]): Promise<number>;
  closeSync(): void;
}

/** A connection of ibm_db, with promises, as it gives them when no callback is passed. */
export interface IbmDbConnection {
  prepare(sql: string): Promise<IbmDbStatement>;
  beginTransaction(): Promise<void>;
  commitTransaction(): Promise<void>;
  rollbackTransaction(): Promise<void>;
  cancel(statement: IbmDbStatement): Promise<boolean>;
  close(): Promise<void>;
}

/** The part of ibm_db, the library of IBM over its CLI driver, the adapter uses. */
export interface IbmDbModule {
  open(connectionString: string, options: { readonly connectTimeout: number }): Promise<IbmDbConnection>;
}
