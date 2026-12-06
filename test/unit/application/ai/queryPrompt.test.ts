import { describe, expect, it } from 'vitest';
import { buildQueryPrompt } from '../../../../src/application/ai/prompts/buildQueryPrompt';
import { extractSql } from '../../../../src/application/ai/prompts/extractSql';

describe('asking the AI for a query', () => {
  it('asks for SQL in the dialect of a relational driver', () => {
    expect(buildQueryPrompt('postgres', 'public.orders(id integer PK)', 'paid orders').system).toContain('PostgreSQL');
  });

  it('asks for one mongosh statement the extension can read for MongoDB', () => {
    const { system, prompt } = buildQueryPrompt('mongodb', 'shop.orders(_id int PK, status string)', 'paid orders');
    expect(system).toContain('mongosh');
    expect(system).toContain('no variables, functions or loops');
    expect(prompt).toContain('shop.orders');
  });

  it('asks for redis-cli commands, explaining the placeholders of the key names', () => {
    const { system, prompt } = buildQueryPrompt('redis', 'db0.user:* keys: user:<number> (hash)', 'the city of user 42');
    expect(system).toContain('one command per line');
    expect(system).toContain('never the placeholder itself');
    expect(prompt).toContain('user:<number> (hash)');
  });

  it('takes the query out of a javascript fence', () => {
    expect(extractSql('```javascript\ndb.orders.find({ status: "paid" })\n```')).toBe('db.orders.find({ status: "paid" })');
  });
});
