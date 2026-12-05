import { describe, expect, it } from 'vitest';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { resolveCredentials } from '../../../src/infrastructure/docker/discovery/resolveCredentials';
import { toReplyRows } from '../../../src/infrastructure/database/redis/values/toReplyRows';

describe('Redis and Valkey drivers', () => {
  it('finds the official images and leaves the web interface out', () => {
    expect(findDriverByImage('redis:8.12.1')?.id).toBe('redis');
    expect(findDriverByImage('redis/redis-stack-server:7.4.0')?.id).toBe('redis');
    expect(findDriverByImage('valkey/valkey:9.2.1')?.id).toBe('valkey');
    expect(findDriverByImage('redis/redisinsight:2.70')).toBeUndefined();
  });

  it('reads the password from the command of the official image or from the environment', () => {
    expect(resolveCredentials('redis', {}, ['redis-server', '--requirepass', 'pw'])).toEqual({ user: '', password: 'pw' });
    expect(resolveCredentials('valkey', { VALKEY_PASSWORD: 'vk' }, [])).toEqual({ user: '', password: 'vk' });
    expect(resolveCredentials('redis', {}, ['redis-server'])).toEqual({ user: '', password: undefined });
  });

  it('lays out maps, lists, scans, pairs and INFO as grids', () => {
    expect(toReplyRows(['HGETALL', 'h'], new Map([['a', '1']]))).toEqual({ columns: ['field', 'value'], rows: [['a', '1']] });
    expect(toReplyRows(['SMEMBERS', 's'], new Set(['x']))).toEqual({ columns: ['value'], rows: [['x']] });
    expect(toReplyRows(['SCAN', '0'], ['0', ['k1', 'k2']])).toEqual({ columns: ['key'], rows: [['k1'], ['k2']] });
    expect(toReplyRows(['HSCAN', 'h', '0'], ['0', ['f', 'v']])).toEqual({ columns: ['field', 'value'], rows: [['f', 'v']] });
    expect(toReplyRows(['ZRANGE', 'z', '0', '-1', 'WITHSCORES'], [['a', 1]])).toEqual({ columns: ['member', 'score'], rows: [['a', 1]] });
    expect(toReplyRows(['INFO'], '# Server\r\nredis_version:8.12.1\r\n')).toEqual({ columns: ['field', 'value'], rows: [['redis_version', '8.12.1']] });
    expect(toReplyRows(['GET', 'missing'], null)).toEqual({ columns: ['value'], rows: [[null]] });
  });
});
