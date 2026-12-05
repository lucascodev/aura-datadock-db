import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { describeEditability } from './describeEditability';
import { getDataModelRules } from '../../dataModels/registry/getDataModelRules';
import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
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

// Deletes run first and inserts last, so a key freed by a delete can be reused in the same save.
export function buildRowChangeStatements(table: TableDefinition, kind: DriverId, isReadOnly: boolean, changes: readonly RowChange[]): ParameterizedStatement[] {
  const editability = describeEditability(table, kind, isReadOnly);
  const rules = getDataModelRules(kind);
  return CHANGE_ORDER.flatMap((type) => changes.filter((change) => change.type === type)).map((change) => {
    assertAllowed(isAllowedChange(editability, change), editability.notice);
    return rules.buildChange(table, kind, change);
  });
}
