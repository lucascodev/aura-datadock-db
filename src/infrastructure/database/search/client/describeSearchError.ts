import { l10n } from '../../../../domain/i18n/translation/l10n';

interface ErrorCause {
  readonly type?: string;
  readonly reason?: string;
  readonly caused_by?: ErrorCause;
}

const MAX_TEXT = 300;

function describeCause(cause: ErrorCause): string {
  const text = [cause.type, cause.reason].filter(Boolean).join(': ');
  return cause.caused_by ? `${text} (${describeCause(cause.caused_by)})` : text;
}

// Errors come as {"error": {"type", "reason", "caused_by"}}, as {"error": "text"}, or as plain text from a proxy.
export function describeSearchError(status: number, body: unknown): string {
  const error = typeof body === 'object' && body !== null ? (body as { error?: unknown }).error : undefined;
  if (typeof error === 'string') {
    return error;
  }
  if (typeof error === 'object' && error !== null) {
    return describeCause(error as ErrorCause);
  }
  const text = typeof body === 'string' ? body.trim().slice(0, MAX_TEXT) : '';
  return text || l10n.t('The server answered with HTTP status {0}.', status);
}
