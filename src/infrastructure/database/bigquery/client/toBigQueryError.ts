import { l10n } from '../../../../domain/i18n/translation/l10n';
import { BigQueryQueryError } from '../errors/BigQueryQueryError';

interface ErrorReply {
  readonly error?: { readonly message?: string; readonly errors?: readonly { readonly message?: string }[] };
}

const LOCATION = /\[(\d+):(\d+)\]/;

// The offset of line L, column C of the statement, as GoogleSQL errors give them in [L:C].
function toPosition(sql: string | undefined, message: string): number | undefined {
  const match = sql ? LOCATION.exec(message) : null;
  if (!sql || !match) {
    return undefined;
  }
  const lines = sql.split('\n');
  const line = Number(match[1]) - 1;
  return lines.slice(0, line).reduce((offset, text) => offset + text.length + 1, 0) + Number(match[2]);
}

export function toBigQueryError(status: number, body: unknown, sql?: string): BigQueryQueryError {
  const error = (body as ErrorReply | undefined)?.error;
  const message = error?.message ?? error?.errors?.[0]?.message ?? (typeof body === 'string' && body.trim() ? body.trim() : l10n.t('The server answered with HTTP status {0}.', status));
  return new BigQueryQueryError(message, toPosition(sql, message));
}
