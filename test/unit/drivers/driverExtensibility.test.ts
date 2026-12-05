import { describe, expect, it, vi } from 'vitest';
import { TEST_ADAPTER_CONTEXT } from '../../fixtures/testAdapterContext';
import { createAdapter } from '../../../src/infrastructure/database/factory/createAdapter';
import { parseConnectionString } from '../../../src/application/connections/saved/parseConnectionString';
import { SavedConnections } from '../../../src/application/connections/saved/SavedConnections';
import { buildRowChangeStatements } from '../../../src/application/editing/rows/buildRowChangeStatements';
import { buildTablePageQuery } from '../../../src/application/editing/tableQuery/buildTablePageQuery';
import { buildRenameTable } from '../../../src/application/editing/structure/buildRenameTable';
import { ConnectionManager } from '../../../src/application/connections/lifecycle/ConnectionManager';
import { MissingPasswordError } from '../../../src/application/connections/errors/MissingPasswordError';
import { isMissingPassword } from '../../../src/application/connections/readiness/isMissingPassword';
import type { DatabaseAdapter } from '../../../src/domain/database/ports/DatabaseAdapter';
import { describeEditability } from '../../../src/application/editing/rows/describeEditability';
import { buildAddColumn } from '../../../src/application/editing/structure/buildAddColumn';
import { buildRenameColumn } from '../../../src/application/editing/structure/buildRenameColumn';
import { buildTruncateTable } from '../../../src/application/editing/structure/buildTruncateTable';
import { toSqlLiteral } from '../../../src/application/sql/building/toSqlLiteral';
import { renderDdl } from '../../../src/application/schema/rendering/ddl/renderDdl';
import { chooseDefaultNamespace } from '../../../src/application/schema/loading/chooseDefaultNamespace';
import { scanStatements } from '../../../src/application/query/analysis/statements/scanStatements';
import { buildExplain } from '../../../src/application/query/analysis/statements/buildExplain';
import { suggestCompletions } from '../../../src/application/completion/suggestions/complete/suggestCompletions';
import { detectDatabaseKind } from '../../../src/infrastructure/docker/discovery/detectDatabaseKind';
import { resolveCredentials } from '../../../src/infrastructure/docker/discovery/resolveCredentials';
import { listDrivers } from '../../../src/drivers/catalog/listDrivers';
import type { ConnectionTarget } from '../../../src/domain/connection/model/ConnectionTarget';
import type { DriverDescriptor } from '../../../src/domain/driver/model/DriverDescriptor';
import type { SavedConnection } from '../../../src/domain/connection/model/SavedConnection';
import { shopSchema, orders } from '../../fixtures/shopSchema';

const { FAKE_ADAPTER, fakeDriver, readOnlyDriver } = vi.hoisted(() => {
  const fakeDriver: DriverDescriptor = {
    id: 'fakedb',
    label: 'FakeDB',
    monogram: 'Fk',
    note: () => 'A driver added by a test',
    dataModel: 'relational',
    category: 'embedded',
    defaultPort: 7777,
    connectionSchemes: ['fakedb'],
    defaultNamespace: 'main',
    dialect: {
      identifierQuote: '~',
      plainIdentifier: /^[a-z]+$/,
      hasHashComments: false,
      hasConditionalComments: false,
      serverSideFunctions: [],
      writeKeywords: ['zap'],
      hasDollarQuotes: false,
      hasBracketIdentifiers: false,
      batchSeparator: undefined,
      backslashEscapes: 'escape-strings-only',
      stringLiteralEscapesBackslash: false,
      assistantName: 'FakeDB',
      commonTypes: ['text'],
      autoIncrementPrimaryKey: 'serial',
      insertAllDefaults: 'DEFAULT VALUES',
      caseInsensitiveLike: 'LIKE',
      unicodeStringPrefix: 'U&',
      likeEscape: " ESCAPE '!'",
      placeholder: (position) => `@p${position}`,
      booleanLiteral: (value) => (value ? 'YES' : 'NO'),
      binaryLiteral: (hex) => `0x${hex}`,
      castToText: (column) => `TEXT(${column})`,
      isBinaryType: (dataType) => dataType === 'raw',
      renameTable: (table, _namespace, newName) => `RENAME ${table} AS ${newName}`,
      pageClause: (limit, offset, isOrdered) => `${isOrdered ? '' : ' ORDER BY NOTHING'} SKIP ${offset} FETCH ${limit}`,
      explain: () => undefined,
      addColumn: (table, column, definition) => `ALTER ${table} WITH ${column} ${definition}`,
      renameColumn: (table, column, newName) => `ALTER ${table} RENAME ${column} AS ${newName}`,
      truncateTable: (table) => `EMPTY ${table}`,
    },
    capabilities: { rowEditing: true, structureEditing: true , clientCertificates: true},
    authentication: 'password',
    docker: {
      imagePatterns: [/(^|\/)fakedb/i],
      resolveCredentials: (env) => ({ user: env.FAKE_USER ?? 'admin', password: env.FAKE_PASSWORD }),
    },
  };
  const readOnlyDriver: DriverDescriptor = {
    ...fakeDriver,
    id: 'fakelake',
    label: 'FakeLake',
    connectionSchemes: ['fakelake'],
    capabilities: { rowEditing: false, structureEditing: false , clientCertificates: true},
    authentication: 'optional',
    docker: undefined,
  };
  return { FAKE_ADAPTER: { name: 'fake adapter' }, fakeDriver, readOnlyDriver };
});

vi.mock('../../../src/drivers/catalog/driverDescriptors', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../../src/drivers/catalog/driverDescriptors')>();
  return { DRIVER_DESCRIPTORS: [...original.DRIVER_DESCRIPTORS, fakeDriver, readOnlyDriver] };
});

vi.mock('../../../src/infrastructure/database/constants/adapterFactories', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../../src/infrastructure/database/constants/adapterFactories')>();
  return { ADAPTER_FACTORIES: { ...original.ADAPTER_FACTORIES, fakedb: () => FAKE_ADAPTER } };
});

describe('adding a driver only through its description and adapter', () => {
  it('appears in the list used by the connection form', () => {
    expect(listDrivers().map((driver) => driver.label)).toContain('FakeDB');
  });

  it('opens its adapter', () => {
    expect(createAdapter({ kind: 'fakedb' } as ConnectionTarget, TEST_ADAPTER_CONTEXT)).toBe(FAKE_ADAPTER);
  });

  it('is accepted in saved connections', async () => {
    const saved: SavedConnection = { id: '1', name: 'fake', kind: 'fakedb', host: 'h', port: 7777, user: 'u', tlsMode: 'off', isReadOnly: false };
    const connections = new SavedConnections({ read: () => [saved], write: async () => undefined });
    await expect(connections.discover()).resolves.toHaveLength(1);
  });

  it('understands its connection string, with its default port', () => {
    expect(parseConnectionString('fakedb://u:p@host/data')).toMatchObject({ kind: 'fakedb', port: '7777' });
  });

  it('is discovered in Docker, with its credentials', () => {
    expect(detectDatabaseKind('acme/fakedb:1')).toBe('fakedb');
    expect(resolveCredentials('fakedb', { FAKE_PASSWORD: 'x' })).toEqual({ user: 'admin', password: 'x' });
  });

  it('chooses its default namespace', () => {
    expect(chooseDefaultNamespace('fakedb', 'other', ['other', 'main'])).toBe('main');
  });

  it('follows its SQL rules in the scanner', () => {
    expect(scanStatements(`SELECT a # b; SELECT 2`, 'fakedb')).toHaveLength(2);
  });

  it('writes literals, DDL and suggestions in its dialect', () => {
    expect(toSqlLiteral('fakedb', Buffer.from([1]))).toBe('0x01');
    expect(renderDdl({ ...shopSchema, kind: 'fakedb' }, { tableNames: ['products'] })).toContain('CREATE TABLE ~public~');
    const [suggestion] = suggestCompletions({ sql: 'SELECT * FROM ', offset: 14, kind: 'fakedb', schemas: [{ ...shopSchema, kind: 'fakedb' }], defaultNamespace: 'public' }).filter((item) => item.label === 'order_items');
    expect(suggestion.insertText).toContain('~');
  });

  it('edits data with its placeholders, without any change in the editor', () => {
    const [statement] = buildRowChangeStatements(orders, 'fakedb', false, [{ type: 'update', key: { id: '1' }, values: { status: 'x' } }]);
    expect(statement.sql).toContain('= @p1 WHERE');
    expect(statement.sql).toContain('= @p2');

    const { page } = buildTablePageQuery(orders, 'fakedb', { offset: 0, limit: 10, filters: [{ column: 'status', operator: 'contains', value: 'a' }] });
    expect(page.sql).toContain('TEXT(~status~)');
    expect(page.sql).toContain(" ESCAPE '!'");
    expect(page.sql).toContain(' SKIP 0 FETCH 10');
    expect(page.sql).not.toContain('LIMIT');
    expect(page.sql).not.toContain('ORDER BY NOTHING');
  });

  it('pages a table without a key in the way its dialect asks', () => {
    const keyless = { ...orders, primaryKey: [] };
    expect(buildTablePageQuery(keyless, 'fakedb', { offset: 0, limit: 10, filters: [] }).page.sql).toContain(' ORDER BY NOTHING SKIP 0 FETCH 10');
  });

  it('writes booleans and text in its dialect, and refuses a plan it cannot show', () => {
    expect(toSqlLiteral('fakedb', true)).toBe('YES');
    expect(toSqlLiteral('fakedb', "it's")).toBe("U&'it''s'");
    expect(() => buildExplain('SELECT 1', 'fakedb')).toThrow('FakeDB cannot show the plan of a query here.');
  });

  it('changes structure with its syntax', () => {
    const table = { namespace: 'n', name: 't' };
    expect(buildRenameTable('fakedb', { namespace: 'n', name: 't' }, 'u')).toContain('RENAME ~n~.~t~ AS ~u~');
    expect(buildAddColumn('fakedb', table, { name: 'c', dataType: 'text', isNullable: false })).toBe('ALTER ~n~.~t~ WITH ~c~ text NOT NULL;');
    expect(buildRenameColumn('fakedb', table, 'c', 'd')).toBe('ALTER ~n~.~t~ RENAME ~c~ AS ~d~;');
    expect(buildTruncateTable('fakedb', table)).toBe('EMPTY ~n~.~t~;');
  });

  it('keeps rows read-only when the driver cannot change them', () => {
    expect(describeEditability(orders, 'fakedb', false)).toMatchObject({ canInsert: true, canUpdate: true, canDelete: true });
    expect(describeEditability(orders, 'fakelake', false)).toEqual({ canInsert: false, canUpdate: false, canDelete: false, notice: 'FakeLake does not support changing rows here.' });
  });

  it('opens without a password when the driver does not require one', async () => {
    const lake = { id: 'lake', key: 'docker:lake', name: 'lake', detail: 'acme/lake', source: 'docker', kind: 'fakelake', host: '127.0.0.1', port: 8080, user: 'u', credentialSource: 'missing', isRemote: false, isReadOnly: false, tls: { mode: 'off' } } satisfies ConnectionTarget;
    const adapter = { connect: async () => undefined, onDisconnect: () => undefined } as unknown as DatabaseAdapter;
    const manager = new ConnectionManager([{ kind: 'docker', discover: async () => [lake, { ...lake, id: 'db', kind: 'fakedb' }] }], { get: async () => undefined }, { readOnly: () => false, openAdapter: () => adapter });
    await manager.refresh();

    expect(isMissingPassword(lake)).toBe(false);
    await expect(manager.getAdapter('lake')).resolves.toBe(adapter);
    await expect(manager.getAdapter('db')).rejects.toBeInstanceOf(MissingPasswordError);
  });
});
