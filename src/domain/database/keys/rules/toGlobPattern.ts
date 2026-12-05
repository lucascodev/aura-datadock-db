const REGEX_SPECIAL = /[.*?+^${}()|[\]\\/]/g;

// The set [...] of a glob, from its opening bracket: its characters are kept, with ^ at the start meaning "none of".
function readSet(glob: string, start: number): { readonly source: string; readonly end: number } | undefined {
  const end = glob.indexOf(']', start + 1);
  if (end === -1) {
    return undefined;
  }
  const inner = glob.slice(start + 1, end);
  const negation = inner.startsWith('^') ? '^' : '';
  return { source: `[${negation}${inner.slice(negation.length).replace(/[\]\\[]/g, '\\$&')}]`, end };
}

// Turns a glob of the SCAN and KEYS commands into a regular expression: * and ? match any text and any character,
// [...] a set of characters, and a backslash escapes the next character.
export function toGlobPattern(glob: string): RegExp {
  let source = '';
  for (let index = 0; index < glob.length; index++) {
    const char = glob[index];
    const set = char === '[' ? readSet(glob, index) : undefined;
    if (set) {
      source += set.source;
      index = set.end;
    } else if (char === '\\' && index + 1 < glob.length) {
      source += glob[++index].replace(REGEX_SPECIAL, '\\$&');
    } else if (char === '*' || char === '?') {
      source += char === '*' ? '[\\s\\S]*' : '[\\s\\S]';
    } else {
      source += char.replace(REGEX_SPECIAL, '\\$&');
    }
  }
  return new RegExp(`^${source}$`);
}
