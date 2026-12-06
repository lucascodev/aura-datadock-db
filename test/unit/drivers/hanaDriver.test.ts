import { Readable } from 'node:stream';
import type { ResultSet } from 'hdb';
import { describe, expect, it } from 'vitest';
import { scanStatements } from '../../../src/application/query/analysis/statements/scanStatements';
import { classifyQuery } from '../../../src/application/query/analysis/classification/classifyQuery';
import { readQueryPlan } from '../../../src/application/query/plan/readQueryPlan';
import type { ConnectionTarget } from '../../../src/domain/connection/model/ConnectionTarget';
import type { CellValue } from '../../../src/domain/database/model/ParameterizedStatement';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { resolveHanaCredentials } from '../../../src/drivers/hana/resolveHanaCredentials';
import { HanaAdapter } from '../../../src/infrastructure/database/hana/adapter/HanaAdapter';
import { readResultSet } from '../../../src/infrastructure/database/hana/client/readResultSet';
import { toHanaClientOptions } from '../../../src/infrastructure/database/hana/config/toHanaClientOptions';
import type { HanaOutcome } from '../../../src/infrastructure/database/hana/model/HanaOutcome';
import type { HanaSession } from '../../../src/infrastructure/database/hana/model/HanaSession';

const target: ConnectionTarget = {
  id: 'h', key: 'saved:h', name: 'h', detail: '', source: 'saved', kind: 'hana', host: 'abc.hana.trial-us10.hanacloud.ondemand.com', port: 443, user: 'DBADMIN', password: 'secret',
  credentialSource: 'secret-storage', isRemote: true, isReadOnly: false, tls: { mode: 'verified' },
};

const empty: HanaOutcome = { columns: [], columnTypes: [], rows: [], truncated: false };

// A session that answers each statement from a table of replies and remembers what it was asked.
class FakeSession implements HanaSession {
  readonly calls: { sql: string; params: readonly CellValue[] }[] = [];
  readonly events: string[] = [];
  private readonly pending: ((error: Error) => void)[] = [];
  private closeListener?: () => void;

  constructor(private readonly answer: (sql: string) => HanaOutcome | Promise<HanaOutcome> = () => empty) {}

  // Closing the session fails what is still running on it, as a closed socket does in hdb.
  run(sql: string, params: readonly CellValue[]): Promise<HanaOutcome> {
    this.calls.push({ sql, params });
    return new Promise((resolve, reject) => {
      this.pending.push(reject);
      Promise.resolve(this.answer(sql)).then(resolve, reject);
    });
  }

  async *stream(): AsyncIterable<{ columns: string[]; rows: unknown[][] }> {
    yield { columns: ['A'], rows: [[1]] };
  }

  setAutoCommit(isOn: boolean): void {
    this.events.push(`autoCommit:${isOn}`);
  }

  async commit(): Promise<void> {
    this.events.push('commit');
  }

  async rollback(): Promise<void> {
    this.events.push('rollback');
  }

  close(): void {
    this.events.push('close');
    this.pending.forEach((reject) => reject(new Error('Connection closed')));
    this.closeListener?.();
  }

  onClose(listener: () => void): void {
    this.closeListener = listener;
  }
}

function fakeResultSet(rows: unknown[][], metadata: ResultSet['metadata']): ResultSet & { wasClosed: boolean } {
  const resultSet = {
    metadata,
    wasClosed: false,
    get closed() {
      return resultSet.wasClosed;
    },
    createArrayStream: () => Readable.from([rows.slice(0, 2), rows.slice(2)]) as unknown as ReturnType<ResultSet['createArrayStream']>,
    close: (callback?: (error?: Error | null) => void) => {
      resultSet.wasClosed = true;
      callback?.(null);
    },
  };
  return resultSet;
}

describe('SAP HANA driver', () => {
  it('finds HANA express with the password of SYSTEM from its command', () => {
    expect(findDriverByImage('saplabs/hanaexpress:2.00.082.00.20250528.1')?.id).toBe('hana');
    expect(resolveHanaCredentials({}, ['--agree-to-sap-license', '--master-password', 'HXEHana1'])).toEqual({ user: 'SYSTEM', password: 'HXEHana1' });
    expect(resolveHanaCredentials({}, ['--master-password=HXEHana1'])).toEqual({ user: 'SYSTEM', password: 'HXEHana1' });
  });

  it('passes only the TLS options that have a value, since hdb turns TLS on at the sight of one', () => {
    expect(toHanaClientOptions(target)).toEqual({ host: target.host, port: 443, user: 'DBADMIN', password: 'secret', useTLS: true, rejectUnauthorized: true });
    expect(toHanaClientOptions({ ...target, port: 39013, database: 'HXE', tls: { mode: 'off' } })).toEqual({ host: target.host, port: 39013, user: 'DBADMIN', password: 'secret', databaseName: 'HXE' });
  });

  it('keeps a SQLScript block whole, END IF included', () => {
    const script = 'CREATE PROCEDURE p AS BEGIN\n  IF 1 = 1 THEN\n    SELECT 1 FROM DUMMY;\n  END IF;\nEND;\nSELECT 2 FROM DUMMY;';
    expect(scanStatements(script, 'hana').map((statement) => statement.text.split('\n')[0])).toEqual(['CREATE PROCEDURE p AS BEGIN', 'SELECT 2 FROM DUMMY']);
    expect(classifyQuery('DO BEGIN DELETE FROM t; END', 'hana').risk).not.toBe('read');
  });

  it('reads a result set up to the limit, closes it, and reads large objects of text as text', async () => {
    const resultSet = fakeResultSet([[1, Buffer.from('olá')], [2, { read: (callback: (error: Error | null, buffer: Buffer | null) => void) => callback(null, Buffer.from('lob')) }], [3, null]], [
      { columnDisplayName: 'ID', dataType: 3 },
      { columnDisplayName: 'NOTE', dataType: 26 },
    ]);
    const outcome = await readResultSet(resultSet, 2);
    expect(outcome).toMatchObject({ columns: ['ID', 'NOTE'], columnTypes: ['INTEGER', 'NCLOB'], rows: [[1, 'olá'], [2, 'lob']], truncated: true });
    expect(resultSet.wasClosed).toBe(true);
  });

  it('saves in one transaction and rolls back when a row is not found', async () => {
    const session = new FakeSession((sql) => ({ ...empty, affectedRows: sql.startsWith('UPDATE') ? 1 : 0 }));
    const adapter = new HanaAdapter(target, async () => session);
    await adapter.connect();
    expect(await adapter.applyStatements([{ sql: 'UPDATE t SET a = ? WHERE id = ?', params: ['x', '1'], preview: '', expectedRows: 1 }])).toBe(1);
    await expect(adapter.applyStatements([{ sql: 'DELETE FROM t WHERE id = ?', params: ['9'], preview: '', expectedRows: 1 }])).rejects.toThrow();
    expect(session.events).toEqual(['autoCommit:false', 'commit', 'autoCommit:true', 'autoCommit:false', 'rollback', 'autoCommit:true']);
  });

  it('explains under a name of its own, reads the plan as a tree and removes it', async () => {
    const plan: HanaOutcome = {
      columns: ['OPERATOR_ID', 'PARENT_OPERATOR_ID', 'OPERATOR_NAME', 'OPERATOR_DETAILS', 'SCHEMA_NAME', 'TABLE_NAME', 'OUTPUT_SIZE', 'SUBTREE_COST'],
      columnTypes: [],
      rows: [[1, null, 'COLUMN SEARCH', 'ORDERS.ID', null, null, 10, 4], [2, 1, 'COLUMN TABLE', 'FILTER CONDITION', 'SHOP', 'ORDERS', 10, 3]],
      truncated: false,
    };
    const session = new FakeSession((sql) => (sql.startsWith('SELECT OPERATOR_ID') ? plan : empty));
    const adapter = new HanaAdapter(target, async () => session);
    const result = await adapter.explain('SELECT id FROM orders', 100);
    const name = String(session.calls[1].params[0]);
    expect(session.calls[0].sql).toBe(`EXPLAIN PLAN SET STATEMENT_NAME = '${name}' FOR SELECT id FROM orders`);
    expect(session.calls[2]).toEqual({ sql: 'DELETE FROM EXPLAIN_PLAN_TABLE WHERE STATEMENT_NAME = ?', params: [name] });
    const tree = readQueryPlan(result);
    expect(tree).toMatchObject({ operation: 'COLUMN SEARCH', selfShare: 0.25, children: [{ operation: 'COLUMN TABLE', relation: 'SHOP.ORDERS', estimatedRows: 10, selfShare: 0.75 }] });
  });

  it('cancels by closing the session, reports it as cancelled, and opens another for the next call', async () => {
    const sessions: FakeSession[] = [];
    const disconnected: string[] = [];
    const adapter = new HanaAdapter(target, async () => {
      const session = new FakeSession((sql) => (sql === 'SLOW' ? new Promise<HanaOutcome>(() => undefined) : empty));
      sessions.push(session);
      return session;
    });
    adapter.onDisconnect(() => disconnected.push('lost'));
    const outcome = expect(adapter.runQuery('SLOW', 10)).rejects.toThrow('canceled');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await adapter.cancelRunningQuery();
    await outcome;
    await adapter.runQuery('SELECT 1 FROM DUMMY', 10);
    expect(sessions).toHaveLength(2);
    expect(disconnected).toEqual([]);
  });
});
