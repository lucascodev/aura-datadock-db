import { DatabaseSync } from 'node:sqlite';
import type { SqliteWorkerRequest } from '../model/SqliteWorkerRequest';
import type { SqliteWorkerResponse } from '../model/SqliteWorkerResponse';
import { applySqliteStatements } from './applySqliteStatements';
import { executeSqliteQuery } from './executeSqliteQuery';

let database: DatabaseSync | undefined;

function openDatabase(path: string, isReadOnly: boolean): void {
  database?.close();
  database = new DatabaseSync(path);
  database.exec('PRAGMA foreign_keys = ON');
  if (isReadOnly) {
    database.exec('PRAGMA query_only = ON');
  }
}

function requireDatabase(): DatabaseSync {
  if (!database) {
    throw new Error('The SQLite database is not open');
  }
  return database;
}

function dispatch(request: SqliteWorkerRequest): unknown {
  switch (request.op) {
    case 'open':
      return openDatabase(request.path, request.isReadOnly);
    case 'query':
      return executeSqliteQuery(requireDatabase(), request.sql, request.params, request.maxRows);
    case 'apply':
      return applySqliteStatements(requireDatabase(), request.statements);
    case 'close':
      database?.close();
      database = undefined;
      return undefined;
  }
}

// The worker process owns the connection, so a long query blocks only this process, and killing it cancels the query.
export function runSqliteWorker(): void {
  process.on('message', (request: SqliteWorkerRequest) => {
    let response: SqliteWorkerResponse;
    try {
      response = { id: request.id, ok: true, result: dispatch(request) };
    } catch (error) {
      response = { id: request.id, ok: false, message: error instanceof Error ? error.message : String(error) };
    }
    process.send?.(response);
  });
  // Without the extension there is nobody to answer.
  process.on('disconnect', () => process.exit(0));
}
