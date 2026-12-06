import { describe, expect, it } from 'vitest';
import { toKeyNamePatterns } from '../../../../src/domain/database/keys/rules/toKeyNamePatterns';

describe('how the keys of a group are named', () => {
  it('stands a placeholder for numbers and keeps the parts the names repeat', () => {
    const patterns = toKeyNamePatterns(['user:1', 'user:2', 'user:7:orders', 'user:9:orders', 'user:12']);
    expect(patterns).toEqual([
      { pattern: 'user:<number>', example: 'user:1' },
      { pattern: 'user:<number>:orders', example: 'user:7:orders' },
    ]);
  });

  it('never shows a part held by one name only, such as an email', () => {
    expect(toKeyNamePatterns(['session:ana@example.com', 'session:bia@example.com']).map(({ pattern }) => pattern)).toEqual(['session:<name>']);
    expect(toKeyNamePatterns(['config:theme']).map(({ pattern }) => pattern)).toEqual(['config:<name>']);
  });

  it('lists the most common pattern first', () => {
    const patterns = toKeyNamePatterns(['cart:1:items', 'cart:2', 'cart:3:items', 'cart:4:items']);
    expect(patterns.map(({ pattern }) => pattern)).toEqual(['cart:<number>:items', 'cart:<number>']);
  });
});
