import type { Collection, Document } from 'mongodb';
import { WRITING_PIPELINE_STAGES } from '../../../../domain/database/constants/writingPipelineStages';
import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import type { CommandOptions } from '../model/CommandOptions';
import type { DocumentOutcome } from '../model/DocumentOutcome';
import { toCellValue } from '../values/toCellValue';
import { toDocumentRows } from '../values/toDocumentRows';

type ReadCommand = Extract<DocumentCommand, { op: 'find' | 'aggregate' | 'count' | 'estimatedCount' | 'distinct' }>;

const COUNT_COLUMN = 'count';

// One document more than shown tells whether the result was cut.
function withinLimit(documents: Document[], options: CommandOptions, fields?: readonly string[]): DocumentOutcome {
  const isTruncated = options.maxRows !== undefined && documents.length > options.maxRows;
  return { ...toDocumentRows(isTruncated ? documents.slice(0, options.maxRows) : documents, fields), truncated: isTruncated };
}

function fetchLimit(limit: number | undefined, options: CommandOptions): number | undefined {
  const cap = options.maxRows === undefined ? undefined : options.maxRows + 1;
  return limit === undefined ? cap : Math.min(limit, cap ?? limit);
}

// A pipeline that writes keeps its last stage last; any other gets a limit so a huge result is not read whole.
function limitPipeline(pipeline: readonly Document[], options: CommandOptions): Document[] {
  const writes = pipeline.some((stage) => WRITING_PIPELINE_STAGES.some((name) => name in stage));
  return writes || options.maxRows === undefined ? [...pipeline] : [...pipeline, { $limit: options.maxRows + 1 }];
}

export async function runReadCommand(collection: Collection, command: ReadCommand, options: CommandOptions): Promise<DocumentOutcome> {
  const { signal } = options;
  switch (command.op) {
    case 'find': {
      const cursor = collection.find(command.filter as Document, { projection: command.projection, sort: command.sort as Document, skip: command.skip, limit: fetchLimit(command.limit, options), signal });
      return withinLimit(await cursor.toArray(), options, command.columns);
    }
    case 'aggregate':
      return withinLimit(await collection.aggregate(limitPipeline(command.pipeline as Document[], options), { signal }).toArray(), options);
    case 'count':
      return { columns: [COUNT_COLUMN], rows: [[await collection.countDocuments(command.filter as Document, { signal })]], truncated: false };
    case 'estimatedCount':
      // Read from the collection metadata, it answers at once and takes no abort signal.
      return { columns: [COUNT_COLUMN], rows: [[await collection.estimatedDocumentCount()]], truncated: false };
    case 'distinct': {
      const values = await collection.distinct(command.field, command.filter as Document);
      return { columns: [command.field], rows: values.map((value) => [toCellValue(value)]), truncated: false };
    }
  }
}
