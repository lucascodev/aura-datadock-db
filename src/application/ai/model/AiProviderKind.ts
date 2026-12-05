/** Where queries are written: a model of VS Code, an API with a key, a local Ollama, or a command line tool already
 * installed and signed in, such as Claude Code. */
export type AiProviderKind = 'vscode' | 'anthropic' | 'openai' | 'ollama' | 'claudeCode' | 'codex' | 'gemini';
