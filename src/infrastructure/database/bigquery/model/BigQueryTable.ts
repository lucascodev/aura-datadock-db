import type { BigQueryField } from './BigQueryField';

interface ForeignKeyConstraint {
  readonly name?: string;
  readonly referencedTable: { readonly datasetId: string; readonly tableId: string };
  readonly columnReferences: readonly { readonly referencingColumn: string; readonly referencedColumn: string }[];
}

/** A table as tables.get gives it, with the keys BigQuery keeps without enforcing them. */
export interface BigQueryTable {
  readonly tableReference: { readonly tableId: string };
  readonly type?: string;
  readonly schema?: { readonly fields?: readonly BigQueryField[] };
  readonly view?: { readonly query?: string };
  readonly materializedView?: { readonly query?: string };
  readonly tableConstraints?: {
    readonly primaryKey?: { readonly columns: readonly string[] };
    readonly foreignKeys?: readonly ForeignKeyConstraint[];
  };
}
