import type { DriverId } from '../../../../domain/driver/model/DriverId';
import type { NamespaceSchema } from '../../../../domain/schema/model/NamespaceSchema';
import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { BigQueryClient } from '../client/BigQueryClient';
import type { BigQueryTable } from '../model/BigQueryTable';
import { listBigQueryItems } from './listBigQueryItems';
import { toBigQueryTableDefinition } from './toBigQueryTableDefinition';

// Reading tables a few at a time keeps a large dataset quick without flooding the API.
const PARALLEL_READS = 8;

function tablePath(dataset: string, table?: string): string {
  return `/datasets/${encodeURIComponent(dataset)}/tables${table === undefined ? '' : `/${encodeURIComponent(table)}`}`;
}

// The columns come from tables.get, which costs nothing, rather than from INFORMATION_SCHEMA, which is billed.
export async function readBigQuerySchema(client: BigQueryClient, kind: DriverId, dataset: string): Promise<NamespaceSchema> {
  const listed = await listBigQueryItems<BigQueryTable>(client, tablePath(dataset), 'tables');
  const tables: TableDefinition[] = [];
  for (let start = 0; start < listed.length; start += PARALLEL_READS) {
    const batch = listed.slice(start, start + PARALLEL_READS);
    const read = await Promise.all(batch.map((table) => client.request<BigQueryTable>('GET', tablePath(dataset, table.tableReference.tableId))));
    tables.push(...read.map((table) => toBigQueryTableDefinition(dataset, table)));
  }
  return { kind, namespace: dataset, tables };
}
