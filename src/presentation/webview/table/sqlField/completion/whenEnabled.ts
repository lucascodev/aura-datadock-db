import type { CompletionSource } from '@codemirror/autocomplete';

export function whenEnabled(isEnabled: () => boolean, source: CompletionSource): CompletionSource {
  return (context) => (isEnabled() ? source(context) : null);
}
