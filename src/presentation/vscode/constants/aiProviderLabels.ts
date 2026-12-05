import type { AiProviderKind } from '../../../application/ai/model/AiProviderKind';

export const AI_PROVIDER_LABELS: Readonly<Record<AiProviderKind, string>> = {
  claudeCode: 'Claude Code',
  codex: 'Codex CLI',
  gemini: 'Gemini CLI',
  ollama: 'Ollama',
  vscode: 'GitHub Copilot',
  anthropic: 'Anthropic API',
  openai: 'OpenAI API',
};
