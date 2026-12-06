import type { KeyShape } from '../../../../domain/database/keys/model/KeyShape';
import { toKeyNamePatterns } from '../../../../domain/database/keys/rules/toKeyNamePatterns';
import { GONE_KEY_TYPE } from '../constants/goneKeyType';
import type { RedisConnection } from '../model/RedisConnection';

// A few patterns say how a group is named; more would only lengthen the schema the AI reads.
const MAX_SHAPES = 5;

// The type of each pattern is read from one key of it, since keys named alike hold the same kind of value.
export async function readKeyShapes(connection: RedisConnection, names: readonly string[]): Promise<KeyShape[]> {
  const patterns = toKeyNamePatterns(names).slice(0, MAX_SHAPES);
  const shapes = await Promise.all(patterns.map(async ({ pattern, example }) => ({ pattern, type: String(await connection.sendCommand(['TYPE', example])) })));
  return shapes.filter((shape) => shape.type !== GONE_KEY_TYPE);
}
