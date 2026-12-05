import type { KeyFilter } from '../model/KeyFilter';
import type { KeyQuery } from '../model/KeyQuery';
import { toGlobPattern } from './toGlobPattern';

function matchesFilter(filter: KeyFilter, name: string, type: string | undefined): boolean {
  const value = filter.column === 'key' ? name : (type ?? '');
  switch (filter.operator) {
    case 'equals':
      return value === filter.value;
    case 'notEquals':
      return value !== filter.value;
    case 'contains':
      return value.toLowerCase().includes(filter.value.toLowerCase());
    case 'startsWith':
      return value.toLowerCase().startsWith(filter.value.toLowerCase());
    case 'greaterThan':
      return value > filter.value;
    case 'lessThan':
      return value < filter.value;
  }
}

// Whether a key belongs to what a screen reads. The type is checked only once it is known, so the names can be
// narrowed first and the types read only for the keys left.
export function matchesKeyQuery(query: KeyQuery, name: string, type?: string): boolean {
  if (query.match && !toGlobPattern(query.match).test(name)) {
    return false;
  }
  return query.filters.every((filter) => (filter.column === 'type' && type === undefined) || matchesFilter(filter, name, type));
}
