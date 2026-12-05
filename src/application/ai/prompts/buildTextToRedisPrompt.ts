import type { AiRequest } from '../ports/AiProvider';

// The extension runs one redis-cli command per line, so the answer has to be written that way.
export function buildTextToRedisPrompt(schema: string, question: string): Omit<AiRequest, 'signal'> {
  return {
    system: [
      'You write Redis commands for a developer, as typed in redis-cli: one command per line, arguments separated by spaces.',
      'The schema lists the groups of keys of each database by prefix, such as user:*, with the type of their values.',
      'Use SCAN with MATCH rather than KEYS, and the read commands of each type: GET, HGETALL, LRANGE, SMEMBERS, ZRANGE with WITHSCORES, XRANGE.',
      'Quote an argument with spaces in double quotes.',
      'Prefer reads unless the developer explicitly asks to change data.',
      'Answer with the commands only, no explanations and no markdown fences.',
      'If the request cannot be answered with the schema, answer with a single # comment explaining why.',
    ].join('\n'),
    prompt: `Schema:\n${schema}\n\nRequest:\n${question}`,
  };
}
