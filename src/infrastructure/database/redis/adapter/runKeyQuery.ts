import { KEY_COLUMN, SIZE_COLUMN, TTL_COLUMN, TYPE_COLUMN, VALUE_COLUMN } from '../../../../domain/database/keys/constants/keyColumns';
import type { KeyValueCommand } from '../../../../domain/database/keys/model/KeyValueCommand';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { readKeyDetails } from '../keys/readKeyDetails';
import { scanKeyNames } from '../keys/scanKeyNames';
import type { RedisConnection } from '../model/RedisConnection';
import type { RedisRows } from '../model/RedisRows';

const COUNT_COLUMN_NAME = 'count';

// A page reads the names of every matching key, keeps its slice and reads the details of those keys only.
export async function runKeyQuery(connection: RedisConnection, command: KeyValueCommand): Promise<RedisRows> {
  if (command.op !== 'scan' && command.op !== 'count') {
    throw new Error(l10n.t('This is not a command that reads keys.'));
  }
  const names = await scanKeyNames(connection, command);
  if (command.op === 'count') {
    return { columns: [COUNT_COLUMN_NAME], rows: [[names.length]] };
  }
  const start = command.offset ?? 0;
  const page = command.limit === undefined ? names.slice(start) : names.slice(start, start + command.limit);
  return { columns: [KEY_COLUMN, TYPE_COLUMN, TTL_COLUMN, SIZE_COLUMN, VALUE_COLUMN], rows: await readKeyDetails(connection, page) };
}
