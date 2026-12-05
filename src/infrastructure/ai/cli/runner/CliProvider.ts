import { spawn } from 'node:child_process';
import { AiConfigurationError } from '../../../../application/ai/errors/AiConfigurationError';
import type { AiProvider, AiRequest } from '../../../../application/ai/ports/AiProvider';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { findToolBinary } from './findToolBinary';
import type { CliTool } from '../model/CliTool';

// A tool thinks for a while; past this it is stopped rather than left running.
const TIMEOUT_MS = 180_000;
const MAX_ERROR_TEXT = 400;
// npm installs tools on Windows as .cmd shims, which only a shell can start; the prompt still goes through stdin.
const SHELL_SCRIPT = /\.(cmd|bat)$/i;

// Runs an installed tool once with the prompt on its standard input and takes what it prints as the answer.
export class CliProvider implements AiProvider {
  readonly label: string;

  constructor(private readonly tool: CliTool) {
    this.label = tool.label;
  }

  async complete(request: AiRequest): Promise<string> {
    const executable = await findToolBinary(this.tool);
    if (!executable) {
      throw new AiConfigurationError(l10n.t('{0} is not installed: the command {1} is not on the PATH, and no app carries it.', this.tool.label, this.tool.command));
    }
    return this.run(executable, `${request.system}\n\n${request.prompt}`, request.signal);
  }

  private run(executable: string, input: string, signal?: AbortSignal): Promise<string> {
    return new Promise((resolve, reject) => {
      const child = spawn(executable, [...this.tool.args], { shell: SHELL_SCRIPT.test(executable), windowsHide: true, timeout: TIMEOUT_MS, signal });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString('utf8')));
      child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString('utf8')));
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) {
          resolve(stdout.trim());
        } else {
          reject(new Error(l10n.t('{0} stopped with code {1}: {2}', this.tool.label, code ?? '?', (stderr || stdout).trim().slice(-MAX_ERROR_TEXT))));
        }
      });
      child.stdin.end(input);
    });
  }
}
