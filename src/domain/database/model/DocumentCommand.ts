import type { JsonValue } from './JsonValue';

type JsonObject = { readonly [key: string]: JsonValue };

interface CollectionCommand {
  readonly collection: string;
}

interface FindCommand extends CollectionCommand {
  readonly op: 'find';
  readonly filter: JsonObject;
  readonly projection?: JsonObject;
  readonly sort?: JsonObject;
  readonly skip?: number;
  readonly limit?: number;
  /** The fields returned as columns, in this order. Without it, the columns are the fields of the documents found. */
  readonly columns?: readonly string[];
}

interface AggregateCommand extends CollectionCommand {
  readonly op: 'aggregate';
  readonly pipeline: readonly JsonObject[];
}

interface CountCommand extends CollectionCommand {
  readonly op: 'count';
  readonly filter: JsonObject;
}

interface EstimatedCountCommand extends CollectionCommand {
  readonly op: 'estimatedCount';
}

interface DistinctCommand extends CollectionCommand {
  readonly op: 'distinct';
  readonly field: string;
  readonly filter: JsonObject;
}

interface InsertCommand extends CollectionCommand {
  readonly op: 'insert';
  readonly documents: readonly JsonObject[];
}

interface UpdateCommand extends CollectionCommand {
  readonly op: 'update';
  readonly filter: JsonObject;
  /** An update document ($set, $unset...) or a pipeline. */
  readonly update: JsonObject | readonly JsonObject[];
  readonly multi: boolean;
}

interface ReplaceCommand extends CollectionCommand {
  readonly op: 'replace';
  readonly filter: JsonObject;
  readonly replacement: JsonObject;
}

interface DeleteCommand extends CollectionCommand {
  readonly op: 'delete';
  readonly filter: JsonObject;
  readonly multi: boolean;
}

interface CreateIndexCommand extends CollectionCommand {
  readonly op: 'createIndex';
  readonly keys: JsonObject;
  readonly options: JsonObject;
}

interface DropIndexCommand extends CollectionCommand {
  readonly op: 'dropIndex';
  readonly name: string;
}

interface DropCommand extends CollectionCommand {
  readonly op: 'drop';
}

// What the extension asks a document database to do. It travels as the text of a statement, in JSON.
export type DocumentCommand =
  | FindCommand
  | AggregateCommand
  | CountCommand
  | EstimatedCountCommand
  | DistinctCommand
  | InsertCommand
  | UpdateCommand
  | ReplaceCommand
  | DeleteCommand
  | CreateIndexCommand
  | DropIndexCommand
  | DropCommand;
