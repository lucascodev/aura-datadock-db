import type { KeyValue } from '../../../domain/database/keys/model/KeyValue';
import type { KeyValueCommand } from '../../../domain/database/keys/model/KeyValueCommand';

const PLAIN_ARGUMENT = /^[^\s"'\\]+$/;

function quote(argument: string): string {
  return PLAIN_ARGUMENT.test(argument) ? argument : JSON.stringify(argument);
}

function line(...args: (string | number)[]): string {
  return args.map((arg) => quote(String(arg))).join(' ');
}

function writeValue(key: string, value: KeyValue): string {
  switch (value.type) {
    case 'string':
      return line('SET', key, value.text);
    case 'hash':
      return line('HSET', key, ...Object.entries(value.fields).flat());
    case 'list':
      return line('RPUSH', key, ...value.items);
    case 'set':
      return line('SADD', key, ...value.members);
    case 'zset':
      return line('ZADD', key, ...Object.entries(value.scores).flatMap(([member, score]) => [score, member]));
    case 'ReJSON-RL':
      return line('JSON.SET', key, '$', value.json);
  }
}

// The preview of a command in the syntax of redis-cli, one command per line, as the editor would run it.
export function renderKeyCommand(command: KeyValueCommand): string {
  switch (command.op) {
    case 'scan':
    case 'count':
      return line('SCAN', 0, 'MATCH', command.pattern, 'COUNT', 1000);
    case 'delete':
      return line('DEL', command.key);
    case 'write': {
      const name = command.renameTo ?? command.key;
      return [
        command.renameTo ? line('RENAMENX', command.key, command.renameTo) : undefined,
        command.value && command.mode === 'update' ? line('DEL', name) : undefined,
        command.value ? writeValue(name, command.value) : undefined,
        command.ttl === undefined ? undefined : command.ttl === null ? line('PERSIST', name) : line('EXPIRE', name, command.ttl),
      ].filter((text): text is string => text !== undefined).join('\n');
    }
  }
}
