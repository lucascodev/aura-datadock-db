import { JSON_KEY_ALIAS, JSON_KEY_TYPE } from '../../../domain/database/keys/constants/jsonKeyType';
import { KEY_COLUMN, TTL_COLUMN, TYPE_COLUMN, VALUE_COLUMN } from '../../../domain/database/keys/constants/keyColumns';
import type { CellValue, ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import { INTEGER_TEXT } from '../constants/numericText';
import { SINGLE_ROW } from '../constants/singleRow';
import type { CellValues, RowChange } from '../model/RowChange';
import { toKeyDatabase } from './toKeyDatabase';
import { toKeyStatement } from './toKeyStatement';
import { toKeyValue } from './toKeyValue';

const DEFAULT_TYPE = 'string';

// An empty TTL means the key never expires.
function toTtl(value: CellValue | undefined): number | null {
  const text = value === null || value === undefined ? '' : String(value).trim();
  if (text === '') {
    return null;
  }
  if (!INTEGER_TEXT.test(text) || Number(text) <= 0) {
    throw new Error(l10n.t('The TTL is a whole number of seconds, or empty for a key that never expires.'));
  }
  return Number(text);
}

function toCreate(database: number, values: CellValues): ParameterizedStatement {
  const key = String(values[KEY_COLUMN] ?? '').trim();
  if (!key) {
    throw new Error(l10n.t('A new key needs a name.'));
  }
  const typed = String(values[TYPE_COLUMN] || DEFAULT_TYPE).trim();
  const type = typed === JSON_KEY_ALIAS ? JSON_KEY_TYPE : typed;
  const ttl = toTtl(values[TTL_COLUMN]);
  const value = toKeyValue(type, String(values[VALUE_COLUMN] ?? ''));
  return toKeyStatement({ op: 'write', database, key, mode: 'create', type, value, ...(ttl === null ? {} : { ttl }) }, SINGLE_ROW);
}

function toUpdate(database: number, key: CellValues, values: CellValues): ParameterizedStatement {
  if (TYPE_COLUMN in values) {
    throw new Error(l10n.t('The type of a key cannot change; delete the key and add it again.'));
  }
  const name = String(key[KEY_COLUMN]);
  const type = String(key[TYPE_COLUMN]);
  const renameTo = KEY_COLUMN in values ? String(values[KEY_COLUMN] ?? '').trim() : undefined;
  return toKeyStatement({
    op: 'write',
    database,
    key: name,
    mode: 'update',
    type,
    ...(renameTo && renameTo !== name ? { renameTo } : {}),
    ...(VALUE_COLUMN in values ? { value: toKeyValue(type, String(values[VALUE_COLUMN] ?? '')) } : {}),
    ...(TTL_COLUMN in values ? { ttl: toTtl(values[TTL_COLUMN]) } : {}),
  }, SINGLE_ROW);
}

// A new key needs a name; its type is a string unless set. An update keeps the type, may rename the key, and
// rewrites the value or the TTL that changed. Each change touches one key, which must be as it was read.
export function buildKeyChange(table: TableDefinition, change: RowChange): ParameterizedStatement {
  const database = toKeyDatabase(table.namespace);
  switch (change.type) {
    case 'insert':
      return toCreate(database, change.values);
    case 'update':
      return toUpdate(database, change.key, change.values);
    case 'delete':
      return toKeyStatement({ op: 'delete', database, key: String(change.key[KEY_COLUMN]) }, SINGLE_ROW);
  }
}
