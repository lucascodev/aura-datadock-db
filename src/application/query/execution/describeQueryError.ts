import type { QueryErrorDetails } from '../model/QueryErrorDetails';

// Driver errors are read by shape, not by class, so the application never imports a driver:
// pg reports `position` (a numeric string) and `hint`; other drivers report neither.
export function describeQueryError(error: unknown): QueryErrorDetails {
  const message = error instanceof Error ? error.message : String(error);
  if (typeof error !== 'object' || error === null) {
    return { message };
  }
  const { position, hint } = error as { position?: unknown; hint?: unknown };
  const offset = Number(position);
  return {
    message,
    ...(Number.isInteger(offset) && offset > 0 ? { position: offset } : {}),
    ...(typeof hint === 'string' && hint.trim() !== '' ? { hint } : {}),
  };
}
