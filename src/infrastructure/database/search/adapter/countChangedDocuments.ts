interface WriteReply {
  readonly result?: string;
  readonly updated?: number;
  readonly deleted?: number;
  readonly created?: number;
  readonly items?: readonly Readonly<Record<string, { readonly error?: unknown }>>[];
}

// A request on one document names its result; one by query counts what it changed; _bulk lists every item.
const UNCHANGED_RESULTS = new Set(['not_found']);

export function countChangedDocuments(body: unknown): number | undefined {
  if (typeof body !== 'object' || body === null) {
    return undefined;
  }
  const reply = body as WriteReply;
  if (typeof reply.result === 'string') {
    return UNCHANGED_RESULTS.has(reply.result) ? 0 : 1;
  }
  if (reply.items) {
    return reply.items.filter((item) => Object.values(item).every((outcome) => !outcome.error)).length;
  }
  const counts = [reply.updated, reply.deleted, reply.created].filter((count): count is number => typeof count === 'number');
  return counts.length > 0 ? counts.reduce((sum, count) => sum + count, 0) : undefined;
}
