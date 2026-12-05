import type { JsonValue } from './JsonValue';

type JsonObject = { readonly [key: string]: JsonValue };

interface FindCommand {
  readonly op: 'find';
  readonly collection: string;
  readonly filter: JsonObject;
  readonly sort?: JsonObject;
  readonly skip?: number;
  readonly limit?: number;
  /** The fields returned as columns, in this order; documents without one give null there. */
  readonly columns: readonly string[];
}

interface CountCommand {
  readonly op: 'count';
  readonly collection: string;
  readonly filter: JsonObject;
}

// What the extension asks a document database to do. It travels as the text of a statement, in JSON.
export type DocumentCommand = FindCommand | CountCommand;
