import { MongoClient, MongoServerError, type ClientSession, type Collection, type Document } from 'mongodb';
import { parseMongoshStatement } from '../../../../application/query/mongosh/commands/parseMongoshStatement';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import type { ParameterizedStatement } from '../../../../domain/database/model/ParameterizedStatement';
import type { QueryResult } from '../../../../domain/database/model/QueryResult';
import type { RowBatch } from '../../../../domain/database/model/RowBatch';
import type { DatabaseAdapter } from '../../../../domain/database/ports/DatabaseAdapter';
import { assertExpectedRows } from '../../../../domain/database/rules/assertExpectedRows';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableRef } from '../../../../domain/schema/model/TableRef';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { executeDocumentCommand } from '../commands/executeDocumentCommand';
import { explainDocumentCommand } from '../commands/explainDocumentCommand';
import { parseDocumentCommand } from '../commands/parseDocumentCommand';
import type { DocumentOutcome } from '../model/DocumentOutcome';
import { listUserCollections } from '../schema/listUserCollections';
import { readCollectionDefinitions } from '../schema/readCollectionDefinitions';
import { toDocumentRows } from '../values/toDocumentRows';
import { toMongoConnection } from './toMongoConnection';

const ADMIN_DATABASE = 'admin';
const SYSTEM_DATABASES = new Set([ADMIN_DATABASE, 'local', 'config']);
const UNAUTHORIZED = 13;
const MONGOS = 'isdbgrid';

interface PlannedChange {
  readonly statement: ParameterizedStatement;
  readonly command: DocumentCommand;
}

// The mongosh text becomes a command in Extended JSON, which parsing turns into BSON values for the driver.
function toBsonCommand(text: string): DocumentCommand {
  return parseDocumentCommand(JSON.stringify(parseMongoshStatement(text)));
}

function toQueryResult(outcome: DocumentOutcome, startedAt: number): QueryResult {
  return { columns: outcome.columns, rows: outcome.rows, affectedRows: outcome.affectedRows, truncated: outcome.truncated, durationMs: Date.now() - startedAt };
}

// MongoDB through the same port as the SQL drivers: the editor speaks mongosh, the table screen sends document
// commands in JSON, rows come back with one column per field, and collections are the tables of the database.
export class MongoAdapter implements DatabaseAdapter {
  private readonly connection: ReturnType<typeof toMongoConnection>;
  private readonly database?: string;
  private client?: MongoClient;
  private supportsTransactions = false;
  private running?: AbortController;
  private disconnectListener?: () => void;

  constructor(target: ConnectionTarget) {
    this.connection = toMongoConnection(target);
    this.database = target.database;
  }

  onDisconnect(listener: () => void): void {
    this.disconnectListener = listener;
  }

  // Transactions need a replica set or a mongos; a standalone server, like the default Docker image, has neither.
  async connect(): Promise<void> {
    this.client = new MongoClient(this.connection.uri, this.connection.options);
    await this.client.connect();
    const hello = await this.client.db(ADMIN_DATABASE).command({ hello: 1 });
    this.supportsTransactions = Boolean(hello.setName) || hello.msg === MONGOS;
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

  runQuery(text: string, maxRows: number): Promise<QueryResult> {
    return this.track(async (signal) => {
      const startedAt = Date.now();
      const command = toBsonCommand(text);
      return toQueryResult(await executeDocumentCommand(this.collectionOf(command), command, { maxRows, signal }), startedAt);
    });
  }

  explain(text: string): Promise<QueryResult> {
    return this.track(async (signal) => {
      const startedAt = Date.now();
      const command = toBsonCommand(text);
      return toQueryResult(await explainDocumentCommand(this.collectionOf(command), command, signal), startedAt);
    });
  }

  queryPage(statement: ParameterizedStatement): Promise<QueryResult> {
    return this.track(async (signal) => {
      const startedAt = Date.now();
      const command = parseDocumentCommand(statement.sql);
      return toQueryResult(await executeDocumentCommand(this.collectionOf(command), command, { signal }), startedAt);
    });
  }

  // Without transactions the changes run in order and stop at the first failure, so earlier ones stay saved.
  async applyStatements(statements: readonly ParameterizedStatement[]): Promise<number> {
    const changes = statements.map((statement) => ({ statement, command: parseDocumentCommand(statement.sql) }));
    if (!this.supportsTransactions) {
      return applyInOrder((command) => this.collectionOf(command), changes);
    }
    const session = this.mongo.startSession();
    try {
      return await session.withTransaction(() => applyInOrder((command) => this.collectionOf(command), changes, session));
    } finally {
      await session.endSession();
    }
  }

  async cancelRunningQuery(): Promise<void> {
    this.running?.abort();
  }

  async *streamRows(statement: ParameterizedStatement, batchSize: number): AsyncIterable<RowBatch> {
    const command = parseDocumentCommand(statement.sql);
    if (command.op !== 'find' || !command.columns) {
      throw new Error(l10n.t('This is not a command MongoDB can run here.'));
    }
    const cursor = this.collectionOf(command).find(command.filter as Document, { sort: command.sort as Document, batchSize });
    try {
      let documents = [];
      let hasYielded = false;
      for await (const document of cursor) {
        documents.push(document);
        if (documents.length === batchSize) {
          yield toDocumentRows(documents, command.columns);
          hasYielded = true;
          documents = [];
        }
      }
      if (documents.length > 0 || !hasYielded) {
        yield toDocumentRows(documents, command.columns);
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

  async readServerVersion(): Promise<string | undefined> {
    const info = await this.mongo.db(ADMIN_DATABASE).admin().buildInfo();
    return typeof info.version === 'string' ? info.version : undefined;
  }

  private collectionOf(command: DocumentCommand): Collection {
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

async function applyInOrder(collectionOf: (command: DocumentCommand) => Collection, changes: readonly PlannedChange[], session?: ClientSession): Promise<number> {
  let affectedRows = 0;
  for (const { statement, command } of changes) {
    const outcome = await executeDocumentCommand(collectionOf(command), command, {}, session);
    assertExpectedRows(statement, outcome.affectedRows ?? 0);
    affectedRows += outcome.affectedRows ?? 0;
  }
  return affectedRows;
}
