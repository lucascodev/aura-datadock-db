import type { CliTool } from '../model/CliTool';

// Each runs once without asking anything: Claude Code in print mode, Codex with exec reading the prompt from "-",
// read-only and without keeping a session, and Gemini, which answers a prompt piped to it. The prompt always goes
// through standard input, never as an argument. The Codex app for desktop carries its own binary outside the PATH.
export const CLI_TOOLS: Readonly<Record<string, CliTool>> = {
  claudeCode: { label: 'Claude Code', command: 'claude', args: ['-p', '--output-format', 'text'] },
  codex: {
    label: 'Codex',
    command: 'codex',
    args: ['exec', '--skip-git-repo-check', '--ephemeral', '--sandbox', 'read-only', '-'],
    app: { windowsPackage: 'OpenAI.Codex', windowsBinary: ['app', 'resources', 'codex.exe'], macBinary: '/Applications/Codex.app/Contents/Resources/codex' },
  },
  gemini: { label: 'Gemini CLI', command: 'gemini', args: [] },
};

// Ollama is reached over its local server; the command only tells whether it is installed.
export const OLLAMA_COMMAND = 'ollama';
