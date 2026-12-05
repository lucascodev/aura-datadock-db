import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { COMMENT_LINE } from '../constants/consoleSyntax';
import type { ConsoleLine } from '../model/ConsoleLine';
import { splitJsonValues } from './splitJsonValues';

const TRIPLE_QUOTED = /"""([\s\S]*?)"""/g;
// These endpoints read newline-delimited JSON even when the body holds a single line.
const NDJSON_ENDPOINT = /\/_(bulk|msearch)(\/|\?|$)/;

function checkJson(value: string): void {
  try {
    JSON.parse(value);
  } catch (error) {
    throw new Error(l10n.t('The body of the request is not valid JSON: {0}', error instanceof Error ? error.message : String(error)));
  }
}

// Comments are dropped and triple-quoted strings become JSON strings, as the console does before sending.
export function readConsoleBody(lines: readonly ConsoleLine[], path: string): Pick<SearchRequest, 'body' | 'isNdjson'> {
  const text = lines
    .filter((line) => !(line.isIgnorable && COMMENT_LINE.test(line.text)))
    .map((line) => line.text)
    .join('\n')
    .replace(TRIPLE_QUOTED, (_match, content: string) => JSON.stringify(content));
  const values = splitJsonValues(text);
  values.forEach(checkJson);
  if (values.length === 0) {
    return { isNdjson: false };
  }
  if (values.length === 1 && !NDJSON_ENDPOINT.test(path)) {
    return { body: values[0], isNdjson: false };
  }
  // Each line of newline-delimited JSON holds a whole value, and the body ends with a line break.
  return { body: `${values.map((value) => value.replace(/\r?\n/g, ' ')).join('\n')}\n`, isNdjson: true };
}
