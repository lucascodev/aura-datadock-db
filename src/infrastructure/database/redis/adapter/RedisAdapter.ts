import { createClient } from '@redis/client';
import { toKeyDatabase } from '../../../../application/editing/keys/toKeyDatabase';
import { tokenizeRedisLine } from '../../../../application/query/redis/lexing/tokenizeRedisLine';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { KEY_DATABASE_PREFIX } from '../../../../domain/database/constants/keyDatabasePrefix';
import type { KeyValueCommand } from '../../../../domain/database/keys/model/KeyValueCommand';
import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import { assertExpectedRows } from '../../../../domain/database/rules/assertExpectedRows';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { toRedisClientOptions } from '../config/toRedisClientOptions';
import type { RedisConnection, RedisSession } from '../model/RedisConnection';
import type { RedisFlavor } from '../model/RedisFlavor';
import { readKeyGroups } from '../schema/readKeyGroups';
import { toReplyRows } from '../values/toReplyRows';
import { readServerInfo } from './readServerInfo';
import { runKeyQuery } from './runKeyQuery';
import { streamKeys } from './streamKeys';
import { writeKey } from '../keys/writeKey';

const DATABASE_INDEX = /^\d+$/;
const SELECT = 'SELECT';

// Redis and Valkey through node-redis. Each numbered database is a namespace with a client of its own, created when
// first used, so the tree, the table screen and the editor never switch databases under each other. The editor runs
// redis-cli commands, where SELECT picks the database of the next ones; the table screen sends key commands in JSON.
export class RedisAdapter implements DatabaseAdapter {
  private readonly clients = new Map<number, Promise<RedisSession>>();
  private readonly kind: DriverId;
  private readonly defaultDatabase: number;
  private queryDatabase: number;
  private disconnectListener?: () => void;

  constructor(
    private readonly target: ConnectionTarget,
    private readonly flavor: RedisFlavor,
  ) {
    this.kind = target.kind;
    this.defaultDatabase = DATABASE_INDEX.test(target.database ?? '') ? Number(target.database) : 0;
    this.queryDatabase = this.defaultDatabase;
  }

  async connect(): Promise<void> {
    await this.connection(this.defaultDatabase);
  }

  async dispose(): Promise<void> {
    const clients = await Promise.allSettled(this.clients.values());
    this.clients.clear();
    await Promise.all(clients.flatMap((client) => (client.status === 'fulfilled' && client.value.isOpen ? [client.value.close()] : [])));
  }

  onDisconnect(listener: () => void): void {
    this.disconnectListener = listener;
  }

  // The databases a connection can choose; the server has 16 unless configured otherwise.
  async listDatabases(): Promise<string[]> {
    const { databases } = await readServerInfo(await this.connection(this.defaultDatabase), this.flavor);
    return Array.from({ length: databases }, (_, index) => String(index));
  }

  // The databases holding keys, and the one of the connection even when empty.
  async listNamespaces(): Promise<string[]> {
    const { usedDatabases } = await readServerInfo(await this.connection(this.defaultDatabase), this.flavor);
    return [...new Set([this.defaultDatabase, ...usedDatabases])].sort((left, right) => left - right).map((index) => `${KEY_DATABASE_PREFIX}${index}`);
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    return (await this.readSchema(namespace)).tables.map(({ name, kind }) => ({ namespace, name, kind }));
  }

  async readSchema(namespace: string): Promise<NamespaceSchema> {
    return readKeyGroups(await this.connection(toKeyDatabase(namespace)), this.kind, namespace);
  }

  async runQuery(text: string, maxRows: number): Promise<QueryResult> {
    const startedAt = Date.now();
    const args = tokenizeRedisLine(text);
    if (args[0]?.toUpperCase() === SELECT) {
      this.queryDatabase = toKeyDatabase(`${KEY_DATABASE_PREFIX}${args[1] ?? ''}`);
      await this.connection(this.queryDatabase);
      return { columns: ['value'], rows: [['OK']], truncated: false, durationMs: Date.now() - startedAt };
    }
    const { columns, rows } = toReplyRows(args, await (await this.connection(this.queryDatabase)).sendCommand(args));
    return { columns, rows: rows.slice(0, maxRows), truncated: rows.length > maxRows, durationMs: Date.now() - startedAt };
  }

  explain(): Promise<QueryResult> {
    return Promise.reject(new Error(l10n.t('{0} has no query plan to show.', this.flavor.label)));
  }

  async queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    const startedAt = Date.now();
    const command = JSON.parse(statement.sql) as KeyValueCommand;
    const { columns, rows } = await runKeyQuery(await this.connection(command.database), command);
    return { columns, rows, truncated: false, durationMs: Date.now() - startedAt };
  }

  // There is no transaction across keys: each change runs on its own, and the save stops at the first key that is
  // not as it was read.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    let total = 0;
    for (const statement of statements) {
      const command = JSON.parse(statement.sql) as KeyValueCommand;
      const connection = await this.connection(command.database);
      const changed = command.op === 'delete' ? Number(await connection.sendCommand(['DEL', command.key])) : command.op === 'write' ? await writeKey(connection, command) : 0;
      assertExpectedRows(statement, changed);
      total += changed;
    }
    return total;
  }

  async cancelRunningQuery(): Promise<void> {
    // The server runs one command at a time and cannot stop it; a page reads its keys in short commands anyway.
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const command = JSON.parse(statement.sql) as KeyValueCommand;
    yield* streamKeys(await this.connection(command.database), command, batchSize);
  }

  async enforceReadOnly(): Promise<void> {
    // The server has no read-only session; the commands of a read-only connection are checked before they run.
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `SCAN 0 MATCH ${table.name} COUNT ${limit}`;
  }

  async readServerVersion(): Promise<string | undefined> {
    return (await readServerInfo(await this.connection(this.defaultDatabase), this.flavor)).version;
  }

  // A client that fails to connect is forgotten, so the next request tries again.
  private connection(database: number): Promise<RedisConnection> {
    let client = this.clients.get(database);
    if (!client) {
      const created = createClient(toRedisClientOptions(this.target, database));
      // node-redis requires an error listener; the same error also rejects the command that was waiting for it.
      created.on('error', () => undefined);
      created.on('end', () => this.disconnectListener?.());
      client = created.connect().then(() => created as unknown as RedisSession);
      // The caller still gets the rejection; this only drops the failed client.
      client.catch(() => this.clients.delete(database));
      this.clients.set(database, client);
    }
    return client;
  }
}
