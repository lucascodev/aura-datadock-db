import type { AiRequest } from '../ports/AiProvider';

// The extension reads a subset of mongosh without running JavaScript, so the answer has to stay inside it.
export function buildTextToMongoshPrompt(schema: string, question: string): Omit<AiRequest, 'signal'> {
  return {
    system: [
      'You write mongosh queries for MongoDB for a developer.',
      'Use only the collections and fields listed in the schema; the fields come from a sample of documents.',
      'Write one statement such as db.<collection>.find({...}).sort({...}).limit(n) or db.<collection>.aggregate([...]).',
      'Use only literal values and ObjectId, ISODate, NumberLong, NumberDecimal or UUID; no variables, functions or loops.',
      'Prefer reads unless the developer explicitly asks to change data.',
      'Answer with the query only, no explanations and no markdown fences.',
      'If the request cannot be answered with the schema, answer with a single // comment explaining why.',
    ].join('\n'),
    prompt: `Schema:\n${schema}\n\nRequest:\n${question}`,
  };
}
