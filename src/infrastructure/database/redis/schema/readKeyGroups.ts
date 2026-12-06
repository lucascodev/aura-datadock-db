import { KEY_SEPARATOR } from '../../../../domain/database/keys/constants/keyNames';
import { KEY_COLUMN, SIZE_COLUMN, TTL_COLUMN, TYPE_COLUMN, VALUE_COLUMN } from '../../../../domain/database/keys/constants/keyColumns';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import { SCAN_COUNT } from '../constants/scanCount';
import type { RedisConnection } from '../model/RedisConnection';
import { readKeyShapes } from './readKeyShapes';

const ALL_KEYS = '*';
// The groups come from the names of this many keys, so a large database still lists quickly.
const SAMPLE_SIZE = 50_000;
// How many names of each group show how its keys are named.
const NAMES_PER_GROUP = 50;

const COLUMNS: readonly TableColumn[] = [
  { name: KEY_COLUMN, dataType: 'key', nullable: false, isPrimaryKey: true },
  { name: TYPE_COLUMN, dataType: 'type', nullable: false, isPrimaryKey: true },
  { name: TTL_COLUMN, dataType: 'seconds', nullable: true, isPrimaryKey: false },
  { name: SIZE_COLUMN, dataType: 'count', nullable: true, isPrimaryKey: false },
  { name: VALUE_COLUMN, dataType: 'value', nullable: true, isPrimaryKey: false },
];

function toGroup(namespace: string, pattern: string): TableDefinition {
  return { namespace, name: pattern, kind: 'table', columns: COLUMNS, primaryKey: [KEY_COLUMN, TYPE_COLUMN], foreignKeys: [], indexes: [] };
}

async function sampleNames(connection: RedisConnection): Promise<string[]> {
  const names: string[] = [];
  let cursor = '0';
  do {
    const [next, keys] = (await connection.sendCommand(['SCAN', cursor, 'COUNT', SCAN_COUNT])) as [string, string[]];
    names.push(...keys);
    cursor = String(next);
  } while (cursor !== '0' && names.length < SAMPLE_SIZE);
  return names;
}

// Some names of each prefix, by the prefix before the first colon, as user for user:42.
function groupByPrefix(names: readonly string[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const name of names.filter((candidate) => candidate.indexOf(KEY_SEPARATOR) > 0)) {
    const prefix = name.slice(0, name.indexOf(KEY_SEPARATOR));
    const group = groups.get(prefix) ?? [];
    if (group.length < NAMES_PER_GROUP) {
      groups.set(prefix, [...group, name]);
    }
  }
  return groups;
}

// A database has no tables, so its keys are grouped by the prefix before the first colon, as user:* for user:42,
// the way keys are usually named; the * group holds every key. A key is identified by its name and type.
// Each prefix group also says how its keys are named; the * group does not, since a key without a prefix may be named
// by a value, such as a session token.
export async function readKeyGroups(connection: RedisConnection, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const groups = [...groupByPrefix(await sampleNames(connection))].sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  const prefixed = await Promise.all(groups.map(async ([prefix, names]) => ({
    ...toGroup(namespace, `${prefix.replace(/[*?[\]\\]/g, '\\$&')}${KEY_SEPARATOR}*`),
    keyShapes: await readKeyShapes(connection, names),
  })));
  return { kind, namespace, tables: [toGroup(namespace, ALL_KEYS), ...prefixed] };
}
