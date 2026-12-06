import { l10n } from '../../../../domain/i18n/translation/l10n';
import { SnowflakeQueryError } from '../errors/SnowflakeQueryError';

interface ErrorReply {
  readonly message?: string;
  readonly code?: string;
}

// Compilation errors say where they are as "line 2 at position 7", the position counted from 0.
const LOCATION = /line (\d+) at position (\d+)/i;

function toPosition(sql: string | undefined, message: string): number | undefined {
  const match = sql ? LOCATION.exec(message) : null;
  if (!sql || !match) {
    return undefined;
  }
  const lines = sql.split('\n');
  const before = lines.slice(0, Number(match[1]) - 1).reduce((offset, text) => offset + text.length + 1, 0);
  return before + Number(match[2]) + 1;
}

export function toSnowflakeError(status: number, body: unknown, sql?: string): SnowflakeQueryError {
  const reply = typeof body === 'object' && body !== null ? (body as ErrorReply) : {};
  const text = reply.message ?? (typeof body === 'string' && body.trim() ? body.trim() : l10n.t('The server answered with HTTP status {0}.', status));
  const message = reply.code ? `${text} (${reply.code})` : text;
  return new SnowflakeQueryError(message, toPosition(sql, text));
}
