import type * as vscode from 'vscode';
import type { AiProvider } from '../../../application/ai/ports/AiProvider';
import type { AiToolFinder } from '../../../application/ai/ports/AiToolFinder';
import { createAiToolFinder } from '../../../infrastructure/ai/cli/runner/createAiToolFinder';
import { createAiProvider } from './createAiProvider';

// The provider of the current settings, created on each request so a change of provider applies at once, and the
// finder of the tools installed on the machine.
export function createAiServices(config: () => vscode.WorkspaceConfiguration, secrets: vscode.SecretStorage): { createAiProvider(): Promise<AiProvider>; aiTools: AiToolFinder } {
  return { createAiProvider: () => createAiProvider(config(), secrets), aiTools: createAiToolFinder() };
}
