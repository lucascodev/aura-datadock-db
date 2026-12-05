import { KEY_COLUMN, SIZE_COLUMN, TTL_COLUMN, TYPE_COLUMN, VALUE_COLUMN } from '../../../../domain/database/keys/constants/keyColumns';
import type { KeyValueCommand } from '../../../../domain/database/keys/model/KeyValueCommand';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { readKeyDetails } from '../keys/readKeyDetails';
import { scanKeyNames } from '../keys/scanKeyNames';
import type { RedisConnection } from '../model/RedisConnection';

// An export reads the details of the matching keys batch by batch; with no key it still gives the header.
export async function* streamKeys(connection: RedisConnection, command: KeyValueCommand, batchSize: number): AsyncIterable<RowBatch> {
  if (command.op !== 'scan') {
    throw new Error(l10n.t('This is not a command that reads keys.'));
  }
  const columns = [KEY_COLUMN, TYPE_COLUMN, TTL_COLUMN, SIZE_COLUMN, VALUE_COLUMN];
  const names = await scanKeyNames(connection, command);
  if (names.length === 0) {
    yield { columns, rows: [] };
  }
  for (let start = 0; start < names.length; start += batchSize) {
    yield { columns, rows: await readKeyDetails(connection, names.slice(start, start + batchSize)) };
  }
}
