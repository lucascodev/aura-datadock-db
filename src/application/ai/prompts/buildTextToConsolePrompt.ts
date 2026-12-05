import type { AiRequest } from '../ports/AiProvider';

// The extension runs requests as the Dev Tools console writes them, so the answer has to be one of those.
export function buildTextToConsolePrompt(schema: string, question: string): Omit<AiRequest, 'signal'> {
  return {
    system: [
      'You write requests to the REST API of Elasticsearch or OpenSearch for a developer, as in the Dev Tools console.',
      'Use only the indexes and fields listed in the schema; the fields come from the mapping of each index.',
      'Write one request: a line with the method and path, such as GET /<index>/_search, then its JSON body on the next lines.',
      'Use the Query DSL and aggregations; match a text field with match or match_phrase, and filter whole values with term on keyword fields.',
      'Prefer reads unless the developer explicitly asks to change data.',
      'Answer with the request only, no explanations and no markdown fences.',
      'If the request cannot be answered with the schema, answer with a single # comment explaining why.',
    ].join('\n'),
    prompt: `Schema:\n${schema}\n\nRequest:\n${question}`,
  };
}
