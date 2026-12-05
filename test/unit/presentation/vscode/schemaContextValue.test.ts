import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { schemaContextValue } from '../../../../src/presentation/vscode/tree/nodes/schema/schemaContextValue';

interface MenuItem {
  readonly command: string;
  readonly when: string;
}

const VIEW_ITEM_PATTERN = /viewItem =~ \/(.+)\//;
const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as { contributes: { menus: { 'view/item/context': MenuItem[] } } };

function isOffered(command: string, contextValue: string): boolean {
  const menu = manifest.contributes.menus['view/item/context'].find((item) => item.command === `auraDataDockDb.${command}` && item.when.includes('auraDataDockDb.schema'));
  const pattern = menu ? VIEW_ITEM_PATTERN.exec(menu.when)?.[1] : undefined;
  if (!pattern) {
    throw new Error(`No schema menu with a viewItem pattern for ${command}`);
  }
  return new RegExp(pattern).test(contextValue);
}

describe('schema item context values', () => {
  it('offers every change when the driver can make them', () => {
    const table = schemaContextValue('table', { rowEditing: true, structureEditing: true , clientCertificates: true});
    const column = schemaContextValue('column', { rowEditing: true, structureEditing: true , clientCertificates: true});
    expect(['openTable', 'addRow', 'addColumn', 'truncateTable', 'dropTable'].every((command) => isOffered(command, table))).toBe(true);
    expect(isOffered('renameColumn', column)).toBe(true);
    expect(isOffered('createTable', schemaContextValue('namespace', { rowEditing: true, structureEditing: true , clientCertificates: true}))).toBe(true);
  });

  it('keeps reading but hides the changes the driver cannot make', () => {
    const capabilities = { rowEditing: false, structureEditing: false , clientCertificates: true};
    const table = schemaContextValue('table', capabilities);
    expect(['openTable', 'newTableQuery', 'showTableDdl', 'exportTable'].every((command) => isOffered(command, table))).toBe(true);
    expect(['addRow', 'addColumn', 'renameTable', 'truncateTable', 'dropTable'].some((command) => isOffered(command, table))).toBe(false);
    expect(isOffered('renameColumn', schemaContextValue('column', capabilities))).toBe(false);
    expect(isOffered('createTable', schemaContextValue('namespace', capabilities))).toBe(false);
    expect(isOffered('showDiagram', schemaContextValue('namespace', capabilities))).toBe(true);
  });

  it('does not offer column changes on the columns of a view', () => {
    expect(isOffered('renameColumn', schemaContextValue('view-column', { rowEditing: true, structureEditing: true , clientCertificates: true}))).toBe(false);
  });
});
