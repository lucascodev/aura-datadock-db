import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';
import type { SnowflakeClient } from '../client/SnowflakeClient';
import type { SnowflakeReply } from '../model/SnowflakeReply';
import { toSnowflakeBindings } from './toSnowflakeBindings';

interface PartitionOptions {
  readonly signal?: AbortSignal;
  readonly onHandle?: (handle: string) => void;
}

// The first partition comes with the columns; the rest are asked for one by one, only while the caller wants more
// rows, and carry the columns of the first.
export async function* readStatementPartitions(client: SnowflakeClient, sql: string, params: readonly CellValue[], options: PartitionOptions = {}): AsyncGenerator<SnowflakeReply> {
  const first = await client.execute(sql, toSnowflakeBindings(params), options);
  yield first;
  const partitions = first.resultSetMetaData?.partitionInfo?.length ?? 1;
  for (let partition = 1; partition < partitions; partition++) {
    const next = await client.fetchPartition(first.statementHandle ?? '', partition, options.signal);
    yield { ...first, data: next.data ?? [] };
  }
}
