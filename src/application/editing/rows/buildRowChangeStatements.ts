import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { buildDelete } from '../changes/buildDelete';
import { buildInsert } from '../changes/buildInsert';
import { buildUpdate } from '../changes/buildUpdate';
import { describeEditability } from './describeEditability';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { buildDocumentChange } from '../documents/buildDocumentChange';
import type { RowChange } from '../model/RowChange';
import type { TableEditability } from '../model/TableEditability';
import { l10n } from '../../../domain/i18n/translation/l10n';

const CHANGE_ORDER: readonly RowChange['type'][] = ['delete', 'update', 'insert'];

function isAllowedChange(editability: TableEditability, change: RowChange): boolean {
  return { insert: editability.canInsert, update: editability.canUpdate, delete: editability.canDelete }[change.type];
}

function assertAllowed(isAllowed: boolean, reason: string | undefined): void {
  if (!isAllowed) {
    throw new Error(reason ?? l10n.t('This change is not allowed.'));
  }
}

function buildSqlChange(table: TableDefinition, kind: DriverId, change: RowChange): ParameterizedStatement {
  switch (change.type) {
    case 'delete':
      return buildDelete(table, kind, change.key);
    case 'update':
      return buildUpdate(table, kind, change.key, change.values);
    case 'insert':
      return buildInsert(table, kind, change.values);
  }
}

// Deletes run first and inserts last, so a key freed by a delete can be reused in the same save.
export function buildRowChangeStatements(table: TableDefinition, kind: DriverId, isReadOnly: boolean, changes: readonly RowChange[]): ParameterizedStatement[] {
  const editability = describeEditability(table, kind, isReadOnly);
  const isDocument = getDriver(kind).dataModel === 'document';
  return CHANGE_ORDER.flatMap((type) => changes.filter((change) => change.type === type)).map((change) => {
    assertAllowed(isAllowedChange(editability, change), editability.notice);
    return isDocument ? buildDocumentChange(table, change) : buildSqlChange(table, kind, change);
  });
}
