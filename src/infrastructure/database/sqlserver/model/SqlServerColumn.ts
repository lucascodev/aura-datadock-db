// The parts of tedious column metadata the adapter reads; tedious does not export these types.
interface SqlServerColumnMetadata {
  readonly colName: string;
  readonly type: { readonly name: string };
  readonly scale?: number;
}

export interface SqlServerColumnValue {
  readonly value: unknown;
  readonly metadata: SqlServerColumnMetadata;
}

export type SqlServerMetadataEvent = readonly SqlServerColumnMetadata[] | Readonly<Record<string, SqlServerColumnMetadata>>;
