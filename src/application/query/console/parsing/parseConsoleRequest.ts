import type { SearchRequest } from '../../../../domain/database/model/SearchRequest';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { REQUEST_LINE } from '../constants/consoleSyntax';
import { readConsoleLines } from '../lines/readConsoleLines';
import { readConsoleBody } from './readConsoleBody';

// The console accepts paths with or without the leading slash, as in GET _cat/indices.
function toPath(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

// One request of the console: its method line, then the body on the lines that follow.
export function parseConsoleRequest(text: string): SearchRequest {
  const lines = readConsoleLines(text);
  const index = lines.findIndex((line) => !line.isIgnorable);
  const match = index === -1 ? null : REQUEST_LINE.exec(lines[index].text);
  if (!match) {
    throw new Error(l10n.t('A request starts with a method and a path, such as GET /orders/_search.'));
  }
  const path = toPath(match[2]);
  return { method: match[1].toUpperCase() as SearchRequest['method'], path, ...readConsoleBody(lines.slice(index + 1), path) };
}
