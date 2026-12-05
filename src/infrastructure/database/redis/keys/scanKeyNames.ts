import type { KeyQuery } from '../../../../domain/database/keys/model/KeyQuery';
import { matchesKeyQuery } from '../../../../domain/database/keys/rules/matchesKeyQuery';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { SCAN_COUNT } from '../constants/scanCount';
import type { RedisConnection } from '../model/RedisConnection';

// Beyond this many names a screen would hold too much; a narrower pattern is the way to look at them.
const MAX_KEYS = 100_000;
const TYPE_BATCH = 500;

async function readTypes(connection: RedisConnection, names: readonly string[]): Promise<string[]> {
  const types: string[] = [];
  for (let start = 0; start < names.length; start += TYPE_BATCH) {
    types.push(...(await Promise.all(names.slice(start, start + TYPE_BATCH).map((name) => connection.sendCommand(['TYPE', name]).then(String)))));
  }
  return types;
}

// SCAN walks the whole database without blocking it, asking the server to keep only one type when the filter names
// one. The names come sorted, since SCAN gives them in no order; the types are read only for a filter SCAN cannot apply.
export async function scanKeyNames(connection: RedisConnection, query: KeyQuery): Promise<string[]> {
  const type = query.filters.find((filter) => filter.column === 'type' && filter.operator === 'equals')?.value;
  const names = new Set<string>();
  let cursor = '0';
  do {
    const [next, keys] = (await connection.sendCommand(['SCAN', cursor, 'MATCH', query.pattern, 'COUNT', SCAN_COUNT, ...(type ? ['TYPE', type] : [])])) as [string, string[]];
    keys.filter((key) => matchesKeyQuery(query, key)).forEach((key) => names.add(key));
    if (names.size > MAX_KEYS) {
      throw new Error(l10n.t('More than {0} keys match; narrow them with a pattern.', MAX_KEYS));
    }
    cursor = String(next);
  } while (cursor !== '0');
  const sorted = [...names].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
  const ordered = query.isDescending ? sorted.reverse() : sorted;
  if (!query.filters.some((filter) => filter.column === 'type' && filter.operator !== 'equals')) {
    return ordered;
  }
  const types = await readTypes(connection, ordered);
  return ordered.filter((name, index) => matchesKeyQuery(query, name, types[index]));
}
