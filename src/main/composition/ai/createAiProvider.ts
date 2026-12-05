import type * as vscode from 'vscode';
import type { AiProvider } from '../../../application/ai/ports/AiProvider';
import type { AiProviderKind } from '../../../application/ai/model/AiProviderKind';
import { AnthropicProvider } from '../../../infrastructure/ai/api/AnthropicProvider';
import { apiKeySecretName } from '../../../application/ai/secrets/apiKeySecretName';
import { CLI_TOOLS } from '../../../infrastructure/ai/cli/constants/cliTools';
import { CliProvider } from '../../../infrastructure/ai/cli/runner/CliProvider';
import { OllamaProvider } from '../../../infrastructure/ai/api/OllamaProvider';
import { OpenAiProvider } from '../../../infrastructure/ai/api/OpenAiProvider';
import { VsCodeLmProvider } from '../../../presentation/vscode/ai/VsCodeLmProvider';

export async function createAiProvider(
  config: vscode.WorkspaceConfiguration,
  secrets: vscode.SecretStorage,
): Promise<AiProvider> {
  const kind = config.get<AiProviderKind>('ai.provider', 'vscode');
  const model = config.get<string>('ai.model', '');

  switch (kind) {
    case 'anthropic':
      return new AnthropicProvider(await secrets.get(apiKeySecretName(kind)), model);
    case 'openai':
      return new OpenAiProvider(await secrets.get(apiKeySecretName(kind)), model);
    case 'claudeCode':
    case 'codex':
    case 'gemini':
      return new CliProvider(CLI_TOOLS[kind]);
    case 'ollama':
      return new OllamaProvider(config.get<string>('ai.ollamaUrl', 'http://localhost:11434'), model);
    case 'vscode':
    default:
      return new VsCodeLmProvider(model);
  }
}
