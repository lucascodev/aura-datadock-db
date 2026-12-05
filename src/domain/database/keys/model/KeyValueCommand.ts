import type { KeyQuery } from './KeyQuery';
import type { KeyValue } from './KeyValue';

interface ScanCommand extends KeyQuery {
  readonly op: 'scan';
  readonly offset?: number;
  readonly limit?: number;
}

interface CountCommand extends KeyQuery {
  readonly op: 'count';
}

interface WriteCommand {
  readonly op: 'write';
  readonly database: number;
  readonly key: string;
  /** A key is created only when it does not exist, and updated only when it exists with this type. */
  readonly mode: 'create' | 'update';
  readonly type: string;
  readonly value?: KeyValue;
  /** Seconds until the key expires; null removes the expiry, and leaving it out keeps the one the key has. */
  readonly ttl?: number | null;
  readonly renameTo?: string;
}

interface DeleteCommand {
  readonly op: 'delete';
  readonly database: number;
  readonly key: string;
}

// What the table screen asks a key-value store to do. It travels as the text of a statement, in JSON.
export type KeyValueCommand = ScanCommand | CountCommand | WriteCommand | DeleteCommand;
