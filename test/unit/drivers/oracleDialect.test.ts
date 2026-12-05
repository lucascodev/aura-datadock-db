import { describe, expect, it } from 'vitest';
import { parseConnectionString } from '../../../src/application/connections/saved/parseConnectionString';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { scanStatements } from '../../../src/application/query/analysis/statements/scanStatements';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { resolveOracleCredentials } from '../../../src/drivers/oracle/resolveOracleCredentials';
import { toOracleConnectOptions } from '../../../src/infrastructure/database/oracle/config/toOracleConnectOptions';
import type { ConnectionTarget } from '../../../src/domain/connection/model/ConnectionTarget';
import { orders } from '../../fixtures/shopSchema';

describe('Oracle dialect', () => {
  it('pages with OFFSET and FETCH and binds :n placeholders', () => {
    const { page } = buildTablePageQuery(orders, 'oracle', { offset: 20, limit: 10, filters: [{ column: 'status', operator: 'contains', value: 'pa' }] });
    expect(page.sql).toContain(`TO_CHAR("status") LIKE :1 ESCAPE '\\'`);
    expect(page.sql).toMatch(/ OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY$/);
  });

  it('keeps a PL/SQL block whole until the line with a slash, as SQL*Plus does', () => {
    const script = "BEGIN\n  UPDATE orders SET status = 'x';\n  COMMIT;\nEND;\n/\nSELECT 1 FROM dual;\nCREATE OR REPLACE PROCEDURE p AS\nBEGIN\n  NULL;\nEND;\n/";
    expect(scanStatements(script, 'oracle').map((statement) => statement.text)).toEqual([
      "BEGIN\n  UPDATE orders SET status = 'x';\n  COMMIT;\nEND;",
      'SELECT 1 FROM dual',
      'CREATE OR REPLACE PROCEDURE p AS\nBEGIN\n  NULL;\nEND;',
    ]);
  });
});

describe('Oracle connections', () => {
  it('reads the JDBC thin form, with and without credentials, and the URL form', () => {
    expect(parseConnectionString('jdbc:oracle:thin:@//db.example.com:1522/SALESPDB')).toMatchObject({ kind: 'oracle', host: 'db.example.com', port: '1522', database: 'SALESPDB' });
    expect(parseConnectionString('jdbc:oracle:thin:app/secret@db.example.com:1521/FREEPDB1')).toMatchObject({ kind: 'oracle', user: 'app', password: 'secret', database: 'FREEPDB1' });
    expect(parseConnectionString('oracle://app:secret@db.example.com/FREEPDB1')).toMatchObject({ kind: 'oracle', port: '1521', database: 'FREEPDB1' });
  });

  it('finds the official image and reads its password', () => {
    expect(findDriverByImage('container-registry.oracle.com/database/free:23.26.4.0')?.id).toBe('oracle');
    expect(findDriverByImage('gvenzl/oracle-free:slim')?.id).toBe('oracle');
    expect(resolveOracleCredentials({ ORACLE_PWD: 'pw' })).toEqual({ user: 'system', password: 'pw', database: 'FREEPDB1' });
    expect(resolveOracleCredentials({ APP_USER: 'app', APP_USER_PASSWORD: 'apw' })).toEqual({ user: 'app', password: 'apw', database: 'FREEPDB1' });
  });

  it('connects with Easy Connect, over TCPS when TLS is on, to FREEPDB1 when no service is named', () => {
    const target = { kind: 'oracle', host: 'db', port: 1521, user: 'app', password: 'pw', tls: { mode: 'off' } } as ConnectionTarget;
    expect(toOracleConnectOptions(target)).toMatchObject({ connectString: 'db:1521/FREEPDB1', sslServerDNMatch: false });
    expect(toOracleConnectOptions({ ...target, database: 'SALES', tls: { mode: 'verified' } })).toMatchObject({ connectString: 'tcps://db:1521/SALES', sslServerDNMatch: true });
  });
});
