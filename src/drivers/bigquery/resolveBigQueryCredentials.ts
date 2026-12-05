import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

const PROJECT_FLAG = '--project=';

// The emulator takes its project in the command, as --project=test, and checks no credentials.
export function resolveBigQueryCredentials(_env: Readonly<Record<string, string>>, command: readonly string[]): ResolvedCredentials {
  const project = command.find((arg) => arg.startsWith(PROJECT_FLAG))?.slice(PROJECT_FLAG.length);
  return { user: '', password: '', database: project || undefined };
}
