import type { Client } from 'pg';

const READ_ONLY_SESSION_SQL = 'SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY';
const READ_ONLY_TRANSACTION_SQL = 'BEGIN TRANSACTION READ ONLY';
const ROLLBACK_SQL = 'ROLLBACK';

// Once on, reads on the main client run one at a time inside BEGIN READ ONLY ... ROLLBACK, which also undoes any
// setting a statement changed, and dedicated clients get the same protection.
export class PostgresReadOnlySession {
  private isEnabled = false;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly client: Client) {}

  async enable(): Promise<void> {
    await this.client.query(READ_ONLY_SESSION_SQL);
    this.isEnabled = true;
  }

  read<T>(read: () => Promise<T>): Promise<T> {
    if (!this.isEnabled) {
      return read();
    }
    const pending = this.queue.then(() => this.readInTransaction(read));
    this.queue = pending.catch(() => undefined);
    return pending;
  }

  async protectSession(client: Client): Promise<void> {
    if (this.isEnabled) {
      await client.query(READ_ONLY_SESSION_SQL);
    }
  }

  async protectTransaction(client: Client): Promise<void> {
    if (this.isEnabled) {
      await client.query(READ_ONLY_TRANSACTION_SQL);
    }
  }

  private async readInTransaction<T>(read: () => Promise<T>): Promise<T> {
    await this.client.query(READ_ONLY_TRANSACTION_SQL);
    try {
      return await read();
    } finally {
      // The rollback only fails when the connection dropped, which the caller already sees as the read failing.
      await this.client.query(ROLLBACK_SQL).catch(() => undefined);
    }
  }
}
