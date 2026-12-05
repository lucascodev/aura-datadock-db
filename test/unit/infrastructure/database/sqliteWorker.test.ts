import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { assertNodeHasSqlite } from '../../../../src/infrastructure/database/sqlite/client/assertNodeHasSqlite';
import { applySqliteStatements } from '../../../../src/infrastructure/database/sqlite/worker/applySqliteStatements';
import { executeSqliteQuery } from '../../../../src/infrastructure/database/sqlite/worker/executeSqliteQuery';

function openShop(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec("CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL); INSERT INTO customers (name) VALUES ('Ana'), ('Bia'), ('Caio');");
  return database;
}

describe('SQLite worker', () => {
  it('runs every statement of a text and gives the result of the last one', () => {
    const database = openShop();
    const outcome = executeSqliteQuery(database, "UPDATE customers SET name = 'Ana Maria' WHERE id = 1; -- rename\nSELECT name FROM customers WHERE id = 1;\n/* done */", [], 10);
    expect(outcome).toMatchObject({ columns: ['name'], columnTypes: ['TEXT'], rows: [['Ana Maria']], truncated: false });
  });

  it('counts the rows a write changed', () => {
    expect(executeSqliteQuery(openShop(), 'DELETE FROM customers WHERE id > ?1', ['1'], 10)).toMatchObject({ columns: [], changes: 2 });
  });

  it('stops at the row limit and says so', () => {
    expect(executeSqliteQuery(openShop(), 'SELECT id FROM customers ORDER BY id', [], 2)).toMatchObject({ rows: [[1], [2]], truncated: true });
  });

  it('keeps integers beyond what a number holds as text', () => {
    expect(executeSqliteQuery(openShop(), 'SELECT 9007199254740993 AS big, 42 AS small', [], 10).rows).toEqual([['9007199254740993', 42]]);
  });

  it('rolls back a save when a statement changes an unexpected number of rows', () => {
    const database = openShop();
    const outcome = applySqliteStatements(database, [
      { sql: 'UPDATE customers SET name = ?1 WHERE id = ?2', params: ['X', '1'], expectedRows: 1 },
      { sql: 'DELETE FROM customers WHERE id = ?1', params: ['99'], expectedRows: 1 },
    ]);
    expect(outcome).toEqual({ changes: 1, mismatch: { index: 1, changes: 0 } });
    expect(executeSqliteQuery(database, 'SELECT name FROM customers WHERE id = 1', [], 10).rows).toEqual([['Ana']]);
  });

  it('explains when the Node.js running it has no SQLite yet', () => {
    expect(() => assertNodeHasSqlite('20.18.0')).toThrow('SQLite needs Node.js 22.13 or later, and this one is 20.18.0.');
    expect(() => assertNodeHasSqlite('22.13.0')).not.toThrow();
    expect(() => assertNodeHasSqlite('24.1.0')).not.toThrow();
  });
});
