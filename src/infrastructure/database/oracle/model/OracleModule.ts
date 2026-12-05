import type * as OracleDb from 'oracledb';

/** node-oracledb, loaded at run time from the drivers downloaded on first use; only its types are compiled in. */
export type OracleModule = typeof OracleDb;
export type OracleConnection = OracleDb.Connection;
export type OracleConnectOptions = OracleDb.ConnectionAttributes;
export type OracleExecuteOptions = OracleDb.ExecuteOptions;
export type OracleMetadata = OracleDb.Metadata<unknown>;
