import { KEY_SEPARATOR, NAME_PLACEHOLDER, NUMBER_PLACEHOLDER } from '../constants/keyNames';
import type { KeyNamePattern } from '../model/KeyNamePattern';

const DIGITS = /^\d+$/;
// A part found in this many of the names, at the same place, is part of how they are named, as orders in user:7:orders.
const REPEATED = 2;

const toPartKey = (part: string, position: number): string => `${position}${KEY_SEPARATOR}${part}`;

function toPartPattern(part: string, position: number, counts: ReadonlyMap<string, number>): string {
  if (position === 0) {
    return part;
  }
  if (DIGITS.test(part)) {
    return NUMBER_PLACEHOLDER;
  }
  return (counts.get(toPartKey(part, position)) ?? 0) >= REPEATED ? part : NAME_PLACEHOLDER;
}

// The first part names the group and stays; a later part stays only when other names repeat it, so an id, an email
// or any other value held in one name becomes a placeholder. The most common patterns come first.
export function toKeyNamePatterns(names: readonly string[]): KeyNamePattern[] {
  const parts = names.map((name) => name.split(KEY_SEPARATOR));
  const counts = new Map<string, number>();
  parts.forEach((split) => split.forEach((part, position) => {
    const key = toPartKey(part, position);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }));
  const found = new Map<string, { example: string; count: number }>();
  parts.forEach((split, index) => {
    const pattern = split.map((part, position) => toPartPattern(part, position, counts)).join(KEY_SEPARATOR);
    found.set(pattern, { example: found.get(pattern)?.example ?? names[index], count: (found.get(pattern)?.count ?? 0) + 1 });
  });
  return [...found].sort(([, left], [, right]) => right.count - left.count).map(([pattern, { example }]) => ({ pattern, example }));
}
