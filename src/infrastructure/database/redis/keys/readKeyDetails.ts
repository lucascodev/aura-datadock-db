import { JSON_KEY_TYPE } from '../../../../domain/database/keys/constants/jsonKeyType';
import { GONE_KEY_TYPE } from '../constants/goneKeyType';
import type { RedisConnection } from '../model/RedisConnection';
import { toPlainReply } from '../values/toPlainReply';

type Reader = readonly [size: readonly string[] | undefined, value: readonly string[]];

// How many entries of a stream the grid shows; the rest is read with XRANGE in the editor.
const STREAM_ENTRIES = '1000';
const NO_EXPIRY = -1;

const READERS: Readonly<Record<string, (key: string) => Reader>> = {
  string: (key) => [['STRLEN', key], ['GET', key]],
  hash: (key) => [['HLEN', key], ['HGETALL', key]],
  list: (key) => [['LLEN', key], ['LRANGE', key, '0', '-1']],
  set: (key) => [['SCARD', key], ['SMEMBERS', key]],
  zset: (key) => [['ZCARD', key], ['ZRANGE', key, '0', '-1', 'WITHSCORES']],
  stream: (key) => [['XLEN', key], ['XRANGE', key, '-', '+', 'COUNT', STREAM_ENTRIES]],
  [JSON_KEY_TYPE]: (key) => [undefined, ['JSON.GET', key]],
};

// A sorted set shows as an object of member and score, ready to be edited and written back.
function toValueText(type: string, reply: unknown): string {
  const plain = toPlainReply(reply);
  if (type === 'string' || type === JSON_KEY_TYPE) {
    return String(plain);
  }
  if (type === 'zset' && Array.isArray(plain)) {
    return JSON.stringify(Object.fromEntries((plain as [string, number][]).map(([member, score]) => [member, Number(score)])));
  }
  return JSON.stringify(plain);
}

async function readKey(connection: RedisConnection, key: string): Promise<unknown[] | undefined> {
  const type = String(await connection.sendCommand(['TYPE', key]));
  if (type === GONE_KEY_TYPE) {
    return undefined;
  }
  const [sizeCommand, valueCommand] = READERS[type]?.(key) ?? [undefined, undefined];
  const [ttl, size, value] = await Promise.all([
    connection.sendCommand(['TTL', key]),
    sizeCommand ? connection.sendCommand(sizeCommand) : undefined,
    valueCommand ? connection.sendCommand(valueCommand) : undefined,
  ]);
  return [key, type, Number(ttl) === NO_EXPIRY ? null : Number(ttl), size === undefined ? null : Number(size), valueCommand ? toValueText(type, value) : null];
}

// The row of each key: name, type, seconds to live, size and value. A key that expired meanwhile is left out.
export async function readKeyDetails(connection: RedisConnection, names: readonly string[]): Promise<unknown[][]> {
  const rows = await Promise.all(names.map((name) => readKey(connection, name)));
  return rows.filter((row): row is unknown[] => row !== undefined);
}
