// Integers are read as BigInt so none loses precision; the ones a number holds exactly go back to being numbers,
// and the rest travel as text, the way the other drivers show a BIGINT out of range.
export function toSqliteCell(value: unknown): unknown {
  if (typeof value !== 'bigint') {
    return value;
  }
  return value >= BigInt(Number.MIN_SAFE_INTEGER) && value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : value.toString();
}
