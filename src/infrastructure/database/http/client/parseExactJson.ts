type ReviverContext = { readonly source?: string };

// JSON numbers past 2^53 lose digits when parsed. Node 21 and later hand the reviver the source text of each
// value, so a whole number that a number cannot hold keeps its digits as text, as the other drivers show it.
function keepLargeIntegers(_key: string, value: unknown, context?: ReviverContext): unknown {
  if (typeof value === 'number' && Number.isInteger(value) && !Number.isSafeInteger(value) && context?.source) {
    return context.source;
  }
  return value;
}

export function parseExactJson(text: string): unknown {
  return JSON.parse(text, keepLargeIntegers as Parameters<typeof JSON.parse>[1]);
}
