import { KEY_COLUMN, SIZE_COLUMN, TTL_COLUMN, TYPE_COLUMN, VALUE_COLUMN } from '../../../../domain/database/keys/constants/keyColumns';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableColumn } from '../../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import { SCAN_COUNT } from '../constants/scanCount';
import type { RedisConnection } from '../model/RedisConnection';

const ALL_KEYS = '*';
const SEPARATOR = ':';
// The groups come from the names of this many keys, so a large database still lists quickly.
const SAMPLE_SIZE = 50_000;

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

// A database has no tables, so its keys are grouped by the prefix before the first colon, as user:* for user:42,
// the way keys are usually named; the * group holds every key. A key is identified by its name and type.
export async function readKeyGroups(connection: RedisConnection, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const prefixes = new Set((await sampleNames(connection)).filter((name) => name.indexOf(SEPARATOR) > 0).map((name) => name.slice(0, name.indexOf(SEPARATOR))));
  const patterns = [...prefixes].sort().map((prefix) => `${prefix.replace(/[*?[\]\\]/g, '\\$&')}${SEPARATOR}*`);
  return { kind, namespace, tables: [ALL_KEYS, ...patterns].map((pattern) => toGroup(namespace, pattern)) };
}
