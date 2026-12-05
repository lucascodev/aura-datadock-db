import type { Readable } from 'node:stream';
import { toClickHouseError } from './toClickHouseError';

function parseLine(line: string): unknown[] {
  try {
    return JSON.parse(line) as unknown[];
  } catch (error) {
    // An error that happens after the first rows are sent comes in the body, as text in place of a row.
    if (error instanceof SyntaxError) {
      throw toClickHouseError(line);
    }
    throw error;
  }
}

// The JSONCompactEachRow formats send one JSON array per line, so rows are read as they arrive.
export async function* readJsonLines(stream: Readable): AsyncGenerator<unknown[]> {
  // Decoding as text in the stream keeps a character split between two chunks whole.
  stream.setEncoding('utf8');
  let pending = '';
  for await (const chunk of stream) {
    const lines = (pending + String(chunk)).split('\n');
    pending = lines.pop() ?? '';
    for (const line of lines.map((text) => text.trim()).filter(Boolean)) {
      yield parseLine(line);
    }
  }
  if (pending.trim()) {
    yield parseLine(pending.trim());
  }
}
