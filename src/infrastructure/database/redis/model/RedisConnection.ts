/** The part of a client of node-redis the adapter uses: a command by its arguments, and a transaction of commands. */
export interface RedisConnection {
  sendCommand(args: readonly string[]): Promise<unknown>;
  multi(): RedisTransaction;
}

interface RedisTransaction {
  addCommand(args: readonly string[]): RedisTransaction;
  exec(): Promise<unknown>;
}

/** A client of one database: its commands, and whether it is open so it can be closed. */
export interface RedisSession extends RedisConnection {
  readonly isOpen: boolean;
  close(): Promise<void>;
}
