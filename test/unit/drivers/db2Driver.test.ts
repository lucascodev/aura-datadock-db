import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { scanStatements } from '../../../src/application/query/analysis/statements/scanStatements';
import type { ConnectionTarget } from '../../../src/domain/connection/model/ConnectionTarget';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { resolveDb2Credentials } from '../../../src/drivers/db2/resolveDb2Credentials';
import { returnsRows } from '../../../src/infrastructure/database/db2/adapter/returnsRows';
import { toDb2ConnectionString } from '../../../src/infrastructure/database/db2/config/toDb2ConnectionString';
import { readZipEntries } from '../../../src/infrastructure/driverPackages/archive/readZipEntries';
import { DRIVER_PACKAGES } from '../../../src/infrastructure/driverPackages/constants/driverPackages';
import { pointMachOLibraryAt } from '../../../src/infrastructure/driverPackages/native/pointMachOLibraryAt';
import { selectFitting } from '../../../src/infrastructure/driverPackages/platform/selectFitting';

const target: ConnectionTarget = {
  id: 'd', key: 'saved:d', name: 'd', detail: '', source: 'saved', kind: 'db2', host: 'db2.example.com', port: 50000, user: 'db2inst1', password: 'se;cret}', database: 'SHOP',
  credentialSource: 'secret-storage', isRemote: true, isReadOnly: true, tls: { mode: 'verified', caFile: 'C:/certs/db2.arm' },
};

describe('Db2 driver', () => {
  it('finds the Community image, now and before, with the user, password and database of its environment', () => {
    expect(findDriverByImage('icr.io/db2_community/db2:12.1.6.0')?.id).toBe('db2');
    expect(findDriverByImage('ibmcom/db2:11.5.8.0')?.id).toBe('db2');
    expect(resolveDb2Credentials({ DB2INST1_PASSWORD: 'secret', DBNAME: 'SHOP' })).toEqual({ user: 'db2inst1', password: 'secret', database: 'SHOP' });
  });

  it('writes the keywords of the CLI driver, with braces around a value that holds a semicolon', () => {
    expect(toDb2ConnectionString(target)).toBe('DATABASE=SHOP;HOSTNAME=db2.example.com;PORT=50000;PROTOCOL=TCPIP;UID=db2inst1;PWD={se;cret}}};SECURITY=SSL;SSLServerCertificate=C:/certs/db2.arm;');
    expect(toDb2ConnectionString({ ...target, password: 'plain', tls: { mode: 'off' } })).toBe('DATABASE=SHOP;HOSTNAME=db2.example.com;PORT=50000;PROTOCOL=TCPIP;UID=db2inst1;PWD=plain;');
    expect(() => toDb2ConnectionString({ ...target, database: undefined })).toThrow('name of the Db2 database');
  });

  it('reads rows only from statements that give them', () => {
    expect(returnsRows('  -- the paid ones\n(SELECT 1 FROM SYSIBM.SYSDUMMY1)')).toBe(true);
    expect(returnsRows('WITH t AS (SELECT 1 AS A FROM SYSIBM.SYSDUMMY1) SELECT * FROM t')).toBe(true);
    expect(returnsRows('CALL SYSPROC.ADMIN_CMD(?)')).toBe(true);
    expect(returnsRows('UPDATE T SET A = 1')).toBe(false);
  });

  it('keeps an SQL PL block whole', () => {
    const script = 'BEGIN\n  IF 1 = 1 THEN\n    DELETE FROM T;\n  END IF;\nEND;\nSELECT 1 FROM SYSIBM.SYSDUMMY1;';
    expect(scanStatements(script, 'db2')).toHaveLength(2);
  });

  it('downloads the CLI driver of IBM for the systems it exists for, and has no build on the others', () => {
    const entry = DRIVER_PACKAGES.find((candidate) => candidate.id === 'ibm_db');
    expect(entry?.tarballs.map((tarball) => tarball.name)).toEqual(['bindings', 'file-uri-to-path', 'fs-extra', 'graceful-fs', 'ibm_db', 'jsonfile', 'universalify']);
    const systems = [{ os: 'win32', cpu: 'x64' }, { os: 'linux', cpu: 'x64' }, { os: 'darwin', cpu: 'arm64' }, { os: 'darwin', cpu: 'x64' }, { os: 'linux', cpu: 'arm64' }];
    expect(systems.map((system) => [selectFitting(entry?.files, system).length, selectFitting(entry?.unpack, system).length])).toEqual([[1, 1], [1, 1], [1, 1], [1, 1], [0, 0]]);
  });

  it('points the real macOS builds of ibm_db at the library next to them', () => {
    const builds = readZipEntries(readFileSync('node_modules/ibm_db/build.zip')).filter((entry) => entry.path.includes('odbc_bindings_mac'));
    expect(builds).toHaveLength(2);
    for (const build of builds) {
      const rewritten = pointMachOLibraryAt(build.data, 'libdb2.dylib', '@loader_path/libdb2.dylib');
      expect(rewritten.includes('@loader_path/libdb2.dylib')).toBe(true);
      expect(rewritten.includes('/Users/bjha/nodework/clidriver/lib/libdb2.dylib')).toBe(false);
      expect(rewritten.length).toBe(build.data.length);
    }
  });
});
