import { MongoClient, MongoServerError } from 'mongodb';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { findRows } from '../commands/findRows';
import { parseDocumentCommand } from '../commands/parseDocumentCommand';
import type { ParsedDocumentCommand } from '../model/ParsedDocumentCommand';
import { listUserCollections } from '../schema/listUserCollections';
import { readCollectionDefinitions } from '../schema/readCollectionDefinitions';
import { toCellValue } from '../values/toCellValue';
import { toMongoConnection } from './toMongoConnection';

const ADMIN_DATABASE = 'admin';
const SYSTEM_DATABASES = new Set([ADMIN_DATABASE, 'local', 'config']);
const UNAUTHORIZED = 13;

// MongoDB through the same port as the SQL drivers: statements carry document commands in JSON, rows come back
// with one column per field, and collections play the part of tables inside a single namespace, the database.
export class MongoAdapter implements DatabaseAdapter {
  private readonly connection: ReturnType<typeof toMongoConnection>;
  private readonly database?: string;
  private client?: MongoClient;
  private running?: AbortController;
  private disconnectListener?: () => void;

  constructor(target: ConnectionTarget) {
    this.connection = toMongoConnection(target);
    this.database = target.database;
  }

  onDisconnect(listener: () => void): void {
    this.disconnectListener = listener;
  }

  async connect(): Promise<void> {
    this.client = new MongoClient(this.connection.uri, this.connection.options);
    await this.client.connect();
    this.client.on('topologyClosed', () => this.disconnectListener?.());
  }

  async dispose(): Promise<void> {
    await this.client?.close();
    this.client = undefined;
  }

  // A user without the listDatabases privilege still reaches the database of its connection.
  async listDatabases(): Promise<string[]> {
    try {
      const { databases } = await this.mongo.db(ADMIN_DATABASE).admin().listDatabases({ nameOnly: true });
      return databases.map((entry) => entry.name).filter((name) => !SYSTEM_DATABASES.has(name)).sort();
    } catch (error) {
      if (error instanceof MongoServerError && error.code === UNAUTHORIZED) {
        return this.database ? [this.database] : [];
      }
      throw error;
    }
  }

  async listNamespaces(): Promise<string[]> {
    return this.database ? [this.database] : [];
  }

  async listTables(namespace: string): Promise<TableRef[]> {
    const collections = await listUserCollections(this.mongo.db(namespace));
    return collections.map((collection) => ({ namespace, name: collection.name, kind: collection.type === 'view' ? 'view' : 'table' }));
  }

  async readSchema(namespace: string): Promise<NamespaceSchema> {
    return { kind: 'mongodb', namespace, tables: await readCollectionDefinitions(this.mongo.db(namespace), namespace) };
  }

  runQuery(): Promise<QueryResult> {
    return Promise.reject(new Error(l10n.t('Running MongoDB queries from an editor is not available yet.')));
  }

  explain(): Promise<QueryResult> {
    return Promise.reject(new Error(l10n.t('Running MongoDB queries from an editor is not available yet.')));
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.track(async (signal) => {
      const startedAt = Date.now();
      const command = parseDocumentCommand(statement.sql);
      const collection = this.collectionOf(command);
      if (command.op === 'count') {
        return { columns: ['count'], rows: [[await collection.countDocuments(command.filter, { signal })]], truncated: false, durationMs: Date.now() - startedAt };
      }
      return { columns: command.columns, rows: await findRows(collection, command, signal), truncated: false, durationMs: Date.now() - startedAt };
    });
  }

  applyStatements(): Promise<number> {
    return Promise.reject(new Error(l10n.t('Editing MongoDB documents is not available yet.')));
  }

  async cancelRunningQuery(): Promise<void> {
    this.running?.abort();
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const command = parseDocumentCommand(statement.sql);
    if (command.op !== 'find') {
      throw new Error(l10n.t('This is not a command MongoDB can run here.'));
    }
    const cursor = this.collectionOf(command).find(command.filter, { sort: command.sort, batchSize });
    try {
      let rows: unknown[][] = [];
      let hasYielded = false;
      for await (const document of cursor) {
        rows.push(command.columns.map((column) => toCellValue(document[column])));
        if (rows.length === batchSize) {
          yield { columns: command.columns, rows };
          hasYielded = true;
          rows = [];
        }
      }
      if (rows.length > 0 || !hasYielded) {
        yield { columns: command.columns, rows };
      }
    } finally {
      await cursor.close();
    }
  }

  // MongoDB has no read-only session, so read-only connections rely on the checks of the extension.
  async enforceReadOnly(): Promise<void> {
    return undefined;
  }

  buildSelectPreview(table: TableRef, limit: number): string {
    return `db.getCollection(${JSON.stringify(table.name)}).find({}).limit(${limit})`;
  }

  private collectionOf(command: ParsedDocumentCommand) {
    if (!this.database) {
      throw new Error(l10n.t('Choose a database to run this on.'));
    }
    return this.mongo.db(this.database).collection(command.collection);
  }

  private async track<T>(work: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const controller = new AbortController();
    this.running = controller;
    try {
      return await work(controller.signal);
    } finally {
      if (this.running === controller) {
        this.running = undefined;
      }
    }
  }

  private get mongo(): MongoClient {
    if (!this.client) {
      throw new Error(l10n.t('MongoDB connection is not open'));
    }
    return this.client;
  }
}
