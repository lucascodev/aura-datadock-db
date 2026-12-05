import { describe, expect, it } from 'vitest';
import { classifyRedis } from '../../../src/application/query/redis/classification/classifyRedis';
import { tokenizeRedisLine } from '../../../src/application/query/redis/lexing/tokenizeRedisLine';
import { scanRedisCommands } from '../../../src/application/query/redis/statements/scanRedisCommands';
import { toGlobPattern } from '../../../src/domain/database/keys/rules/toGlobPattern';

describe('redis-cli commands', () => {
  it('takes one command per line, leaving blank lines and comments out', () => {
    const text = '# the cart\nHGETALL cart:1\n\n  // count\n  SCARD tag:hot  \r\nGET x';
    const statements = scanRedisCommands(text);
    expect(statements.map((statement) => statement.text)).toEqual(['HGETALL cart:1', 'SCARD tag:hot', 'GET x']);
    expect(text.slice(statements[1].start, statements[1].end)).toBe('SCARD tag:hot');
  });

  it('splits arguments as redis-cli does, with its quotes and escapes', () => {
    expect(tokenizeRedisLine('SET "a key" \'it\\\'s\'')).toEqual(['SET', 'a key', "it's"]);
    expect(tokenizeRedisLine('SET k "line\\nnext \\x41 \\"q\\""')).toEqual(['SET', 'k', 'line\nnext A "q"']);
    expect(tokenizeRedisLine('  GET   k  ')).toEqual(['GET', 'k']);
    expect(() => tokenizeRedisLine('SET k "open')).toThrow('must end with its quote');
    expect(() => tokenizeRedisLine('SET k "a"b')).toThrow('must end with its quote');
  });

  it('judges each command, and the subcommand of commands such as CONFIG', () => {
    expect(classifyRedis('GET a\nHGETALL b\nSCAN 0 MATCH user:*\nCONFIG GET maxmemory\nobject encoding a').risk).toBe('read');
    expect(classifyRedis('SET a 1').risk).toBe('write');
    expect(classifyRedis('DEL a b').risk).toBe('write');
    expect(classifyRedis('CLIENT SETNAME x').risk).toBe('write');
    expect(classifyRedis('FLUSHDB')).toMatchObject({ risk: 'destructive', reasons: ['FLUSHDB removes data or changes how the server runs'] });
    expect(classifyRedis('config set maxmemory 1mb')).toMatchObject({ risk: 'destructive', reasons: ['CONFIG SET removes data or changes how the server runs'] });
    expect(classifyRedis('SET k "open').risk).toBe('write');
  });

  it('reads glob patterns as SCAN does', () => {
    expect(toGlobPattern('user:*').test('user:42')).toBe(true);
    expect(toGlobPattern('user:?').test('user:42')).toBe(false);
    expect(toGlobPattern('[cq]*').test('queue')).toBe(true);
    expect(toGlobPattern('[^cq]*').test('queue')).toBe(false);
    expect(toGlobPattern('a.b\\*').test('a.b*')).toBe(true);
    expect(toGlobPattern('a.b\\*').test('aXb*')).toBe(false);
  });
});
