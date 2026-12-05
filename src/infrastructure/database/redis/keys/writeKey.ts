import type { KeyValueCommand } from '../../../../domain/database/keys/model/KeyValueCommand';
import type { RedisConnection } from '../model/RedisConnection';
import { toWriteCommands } from './toWriteCommands';

type WriteCommand = Extract<KeyValueCommand, { op: 'write' }>;

function expiryCommands(key: string, ttl: number | null | undefined, previousMs: number): string[][] {
  if (ttl === undefined) {
    // Writing the value again drops the expiry, so the one the key had is put back.
    return previousMs > 0 ? [['PEXPIRE', key, String(previousMs)]] : [];
  }
  return ttl === null ? [['PERSIST', key]] : [['EXPIRE', key, String(ttl)]];
}

// Whether the key is as the screen read it: missing for a new key, present with its type for an update.
async function isAsRead(connection: RedisConnection, command: WriteCommand): Promise<boolean> {
  const type = String(await connection.sendCommand(['TYPE', command.key]));
  return command.mode === 'create' ? type === 'none' : type === command.type;
}

// Writes one key and says how many it changed: none when the key is not as it was read or the new name is taken.
// The value and its expiry go in one transaction, so a failure leaves the key as it was.
export async function writeKey(connection: RedisConnection, command: WriteCommand): Promise<number> {
  if (!(await isAsRead(connection, command))) {
    return 0;
  }
  if (command.renameTo && Number(await connection.sendCommand(['RENAMENX', command.key, command.renameTo])) === 0) {
    return 0;
  }
  const key = command.renameTo ?? command.key;
  const previousMs = command.value && command.mode === 'update' ? Number(await connection.sendCommand(['PTTL', key])) : 0;
  const commands = [
    ...(command.value && command.mode === 'update' ? [['DEL', key]] : []),
    ...(command.value ? toWriteCommands(key, command.value) : []),
    ...(command.value || command.ttl !== undefined ? expiryCommands(key, command.ttl, previousMs) : []),
  ];
  if (commands.length > 0) {
    await commands.reduce((transaction, args) => transaction.addCommand(args), connection.multi()).exec();
  }
  return 1;
}
