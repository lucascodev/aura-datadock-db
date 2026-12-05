import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { readJsonLines } from '../../../../src/infrastructure/database/clickhouse/client/readJsonLines';
import { toClickHouseError } from '../../../../src/infrastructure/database/clickhouse/client/toClickHouseError';

async function readAll(chunks: Buffer[]): Promise<unknown[][]> {
  const rows: unknown[][] = [];
  for await (const row of readJsonLines(Readable.from(chunks))) {
    rows.push(row);
  }
  return rows;
}

describe('ClickHouse client', () => {
  it('reads one row per line, even when a line or a character is split between chunks', async () => {
    const text = Buffer.from('["name"]\n["String"]\n["São Paulo"]\n["Zürich"]', 'utf8');
    const splitInsideCharacter = text.indexOf(Buffer.from('ã')) + 1;
    expect(await readAll([text.subarray(0, splitInsideCharacter), text.subarray(splitInsideCharacter)])).toEqual([['name'], ['String'], ['São Paulo'], ['Zürich']]);
  });

  it('turns an exception sent in place of a row into an error', async () => {
    const chunks = [Buffer.from('["n"]\n["UInt64"]\n["1"]\nCode: 241. DB::Exception: Memory limit exceeded. (MEMORY_LIMIT_EXCEEDED) (version 25.8.1.1)\n')];
    await expect(readAll(chunks)).rejects.toThrow('Memory limit exceeded. (MEMORY_LIMIT_EXCEEDED)');
  });

  it('cleans the exception text and reads the position of a syntax error', () => {
    const error = toClickHouseError('Code: 62. DB::Exception: Syntax error: failed at position 15 (FROM): FROM shop.orders. (SYNTAX_ERROR) (version 25.8.11.66 (official build))');
    expect(error.message).toBe('Syntax error: failed at position 15 (FROM): FROM shop.orders. (SYNTAX_ERROR)');
    expect(error.position).toBe(15);
  });
});
