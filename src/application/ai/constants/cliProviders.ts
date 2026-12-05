import type { AiProviderKind } from '../model/AiProviderKind';

// Providers that are command line tools of the machine, run with the account they are signed in with.
export const CLI_PROVIDERS: readonly AiProviderKind[] = ['claudeCode', 'codex', 'gemini'];
