import type * as DuckDb from '@duckdb/node-api';

/** The library, as loaded at run time from the drivers downloaded on first use; only its types are compiled in. */
export type DuckDbModule = typeof DuckDb;
export type DuckDbInstance = DuckDb.DuckDBInstance;
export type DuckDbConnection = DuckDb.DuckDBConnection;
export type DuckDbValueConverter = DuckDb.DuckDBValueConverter<unknown>;
