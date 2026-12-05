// Replies of RESP3 come as maps, sets and buffers; they are turned into plain objects, arrays and text.
export function toPlainReply(reply: unknown): unknown {
  if (reply instanceof Map) {
    return Object.fromEntries([...reply].map(([key, value]) => [String(key), toPlainReply(value)]));
  }
  if (reply instanceof Set || Array.isArray(reply)) {
    return [...reply].map(toPlainReply);
  }
  if (Buffer.isBuffer(reply)) {
    return reply.toString('utf8');
  }
  if (typeof reply === 'object' && reply !== null) {
    return Object.fromEntries(Object.entries(reply).map(([key, value]) => [key, toPlainReply(value)]));
  }
  return reply;
}
