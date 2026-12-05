import type { KeyValue } from '../../../../domain/database/keys/model/KeyValue';

// The commands that store a value under a key that does not exist yet.
export function toWriteCommands(key: string, value: KeyValue): string[][] {
  switch (value.type) {
    case 'string':
      return [['SET', key, value.text]];
    case 'hash':
      return [['HSET', key, ...Object.entries(value.fields).flat()]];
    case 'list':
      return [['RPUSH', key, ...value.items]];
    case 'set':
      return [['SADD', key, ...value.members]];
    case 'zset':
      return [['ZADD', key, ...Object.entries(value.scores).flatMap(([member, score]) => [String(score), member])]];
    case 'ReJSON-RL':
      return [['JSON.SET', key, '$', value.json]];
  }
}
