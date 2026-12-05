import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { SearchClient } from '../client/SearchClient';
import { SearchQueryError } from '../errors/SearchQueryError';
import { toIndexDefinition } from './toIndexDefinition';

type Properties = Parameters<typeof toIndexDefinition>[3];
type Mappings = Record<string, { readonly mappings?: { readonly properties?: Properties } }>;
type Aliases = Record<string, { readonly aliases?: Record<string, unknown> }>;
interface DataStreams {
  readonly data_streams?: readonly { readonly name: string; readonly indices: readonly { readonly index_name: string }[] }[];
}

// Indexes whose name starts with a dot belong to the server and its plugins, as do the backing indexes of data streams.
const INTERNAL = /^\./;

function mergeProperties(mappings: Mappings, indexes: readonly string[]): Properties {
  return Object.assign({}, ...indexes.map((index) => mappings[index]?.mappings?.properties ?? {})) as Properties;
}

// Aliases read the indexes they point at, as a view reads its tables.
function listAliases(aliases: Aliases): Map<string, string[]> {
  const members = new Map<string, string[]>();
  for (const [index, entry] of Object.entries(aliases)) {
    Object.keys(entry.aliases ?? {}).filter((alias) => !INTERNAL.test(alias)).forEach((alias) => members.set(alias, [...(members.get(alias) ?? []), index]));
  }
  return members;
}

// Data streams need a feature some distributions turn off, so a refusal of the server means there are none.
function withoutDataStreams(error: unknown): DataStreams {
  if (error instanceof SearchQueryError) {
    return {};
  }
  throw error;
}

// The cluster has no schemas, so its indexes, data streams and aliases all live in the one namespace.
export async function readSearchSchema(client: SearchClient, kind: DriverId, namespace: string): Promise<NamespaceSchema> {
  const [mappings, aliases, streams] = await Promise.all([
    client.readJson('GET', '/_mapping?expand_wildcards=all') as Promise<Mappings>,
    client.readJson('GET', '/_alias') as Promise<Aliases>,
    (client.readJson('GET', '/_data_stream') as Promise<DataStreams>).catch(withoutDataStreams),
  ]);
  const tables: TableDefinition[] = [
    ...Object.keys(mappings).filter((index) => !INTERNAL.test(index)).map((index) => toIndexDefinition(namespace, index, 'table', mergeProperties(mappings, [index]))),
    ...(streams.data_streams ?? []).filter((stream) => !INTERNAL.test(stream.name)).map((stream) => toIndexDefinition(namespace, stream.name, 'table', mergeProperties(mappings, stream.indices.slice(-1).map((index) => index.index_name)))),
    ...[...listAliases(aliases)].map(([alias, indexes]) => toIndexDefinition(namespace, alias, 'view', mergeProperties(mappings, indexes))),
  ];
  return { kind, namespace, tables: tables.sort((left, right) => left.name.localeCompare(right.name)) };
}
